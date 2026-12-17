// A local stand-in for the Supabase API gateway on :54341, enough for the
// admin panel (see ./stack.sh): /rest/v1 → PostgREST (:54340), a tiny
// GoTrue (password sign-in, refresh, user, logout) and Storage (signed
// uploads, list, delete, public read). Storage permission checks run the
// REAL storage RLS policies from the migration, as `authenticated` with
// the caller's JWT claims, inside Postgres. Local testing only: the JWT
// secret and the two accounts below are fixed test values.
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import postgres from "postgres";

const SECRET = "p8-local-jwt-secret-that-is-at-least-32-characters";
const STATE =
  process.env.ADMIN_STACK_DIR ?? path.join(os.tmpdir(), "kazeos-admin-stack");
const STORE = path.join(STATE, "storage");
const sql = postgres("postgres://postgres@127.0.0.1:54339/kaze", {
  max: 4,
  onnotice: () => {},
});

const USERS = {
  "admin@local.test": {
    id: "11111111-1111-4111-8111-111111111111",
    password: "local-admin-password",
    app_metadata: { provider: "email", role: "admin" },
  },
  "user@local.test": {
    id: "22222222-2222-4222-8222-222222222222",
    password: "local-user-password",
    app_metadata: { provider: "email" },
  },
};

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
export function sign(payload) {
  const h = b64({ alg: "HS256", typ: "JWT" });
  const p = b64(payload);
  const s = createHmac("sha256", SECRET)
    .update(`${h}.${p}`)
    .digest("base64url");
  return `${h}.${p}.${s}`;
}
function verify(token) {
  const [h, p, s] = String(token ?? "").split(".");
  if (!h || !p || !s) return null;
  const expected = createHmac("sha256", SECRET).update(`${h}.${p}`).digest();
  const got = Buffer.from(s, "base64url");
  if (got.length !== expected.length || !timingSafeEqual(got, expected))
    return null;
  const claims = JSON.parse(Buffer.from(p, "base64url").toString());
  if (typeof claims.exp === "number" && claims.exp * 1000 < Date.now())
    return null;
  return claims;
}
const bearer = (req) =>
  verify((req.headers.authorization ?? "").replace(/^Bearer /, ""));

function userOf(email) {
  const u = USERS[email];
  return {
    id: u.id,
    aud: "authenticated",
    role: "authenticated",
    email,
    email_confirmed_at: "2026-12-16T00:00:00Z",
    app_metadata: u.app_metadata,
    user_metadata: {},
    identities: [],
    created_at: "2026-12-16T00:00:00Z",
    updated_at: "2026-12-16T00:00:00Z",
  };
}
function session(email) {
  const u = USERS[email];
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    sub: u.id,
    aud: "authenticated",
    role: "authenticated",
    email,
    app_metadata: u.app_metadata,
    user_metadata: {},
    iat: now,
    exp: now + 3600,
    session_id: randomUUID(),
  };
  return {
    access_token: sign(claims),
    token_type: "bearer",
    expires_in: 3600,
    expires_at: now + 3600,
    refresh_token: `refresh:${email}:${randomUUID()}`,
    user: userOf(email),
  };
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD",
  "access-control-expose-headers": "*",
};
function send(res, status, body, headers = {}) {
  const json = body === undefined ? "" : JSON.stringify(body);
  res.writeHead(status, {
    ...CORS,
    "content-type": "application/json",
    ...headers,
  });
  res.end(json);
}
const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });

/** Runs `fn` as `authenticated` with `claims`, so storage RLS applies. */
async function asUser(claims, fn, { commit = true } = {}) {
  let out;
  try {
    await sql.begin(async (tx) => {
      await tx`select set_config('request.jwt.claims', ${JSON.stringify(claims)}, true)`;
      await tx`set local role authenticated`;
      out = await fn(tx);
      if (!commit)
        throw Object.assign(new Error("rollback"), { rollback: true });
    });
  } catch (e) {
    if (!e.rollback) throw e;
  }
  return out;
}

async function storage(req, res, url) {
  const parts = url.pathname.split("/").slice(3).map(decodeURIComponent); // after /storage/v1
  // POST /object/upload/sign/:bucket/:path  (create a signed upload URL)
  // PUT  /object/upload/sign/:bucket/:path?token=  (upload with it)
  if (parts[0] === "object" && parts[1] === "upload" && parts[2] === "sign") {
    const bucket = parts[3];
    const name = parts.slice(4).join("/");
    if (req.method === "POST") {
      const claims = bearer(req);
      if (!claims)
        return send(res, 400, {
          statusCode: "403",
          error: "Unauthorized",
          message: "invalid JWT",
        });
      const upsert = req.headers["x-upsert"] === "true";
      try {
        // Probe the insert policy (and update, when upserting), then roll back.
        await asUser(
          claims,
          async (tx) => {
            await tx`insert into storage.objects (bucket_id, name) values (${bucket}, ${`__probe__/${randomUUID()}`})`;
            if (upsert)
              await tx`update storage.objects set metadata = metadata where bucket_id = ${bucket} and name = ${name}`;
          },
          { commit: false },
        );
      } catch (e) {
        return send(res, 400, {
          statusCode: "403",
          error: "Unauthorized",
          message: String(e.message),
        });
      }
      const token = sign({
        bucket,
        name,
        upsert,
        exp: Math.floor(Date.now() / 1000) + 7200,
      });
      return send(res, 200, {
        url: `/object/upload/sign/${bucket}/${name}?token=${token}`,
      });
    }
    if (req.method === "PUT") {
      const t = verify(url.searchParams.get("token"));
      if (!t || t.bucket !== bucket || t.name !== name)
        return send(res, 400, {
          statusCode: "403",
          error: "Unauthorized",
          message: "bad token",
        });
      const body = await readBody(req);
      const type = String(
        req.headers["content-type"] ?? "application/octet-stream",
      ).split(";")[0];
      const [b] =
        await sql`select file_size_limit, allowed_mime_types from storage.buckets where id = ${bucket}`;
      if (!b)
        return send(res, 400, {
          statusCode: "404",
          error: "Bucket not found",
          message: "Bucket not found",
        });
      if (b.file_size_limit && body.length > Number(b.file_size_limit))
        return send(res, 413, {
          statusCode: "413",
          error: "Payload too large",
          message: "The object exceeded the maximum allowed size",
        });
      if (b.allowed_mime_types && !b.allowed_mime_types.includes(type))
        return send(res, 415, {
          statusCode: "415",
          error: "invalid_mime_type",
          message: `mime type ${type} is not supported`,
        });
      const [existing] =
        await sql`select id from storage.objects where bucket_id = ${bucket} and name = ${name}`;
      if (existing && !t.upsert)
        return send(res, 409, {
          statusCode: "409",
          error: "Duplicate",
          message: "The resource already exists",
        });
      const file = path.join(STORE, bucket, name);
      if (!file.startsWith(path.join(STORE, bucket) + path.sep))
        return send(res, 400, { message: "bad path" });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, body);
      const metadata = {
        size: body.length,
        mimetype: type,
        cacheControl: String(req.headers["cache-control"] ?? ""),
      };
      await sql`insert into storage.objects (bucket_id, name, metadata) values (${bucket}, ${name}, ${sql.json(metadata)})
        on conflict (bucket_id, name) do update set metadata = excluded.metadata, updated_at = now()`;
      return send(res, 200, { Key: `${bucket}/${name}` });
    }
  }
  // POST /object/copy  { bucketId, sourceKey, destinationKey }
  if (parts[0] === "object" && parts[1] === "copy" && req.method === "POST") {
    const claims = bearer(req);
    if (!claims)
      return send(res, 400, {
        statusCode: "403",
        error: "Unauthorized",
        message: "invalid JWT",
      });
    const { bucketId, sourceKey, destinationKey } = JSON.parse(
      (await readBody(req)).toString() || "{}",
    );
    const src = path.join(STORE, bucketId, sourceKey);
    const dst = path.join(STORE, bucketId, destinationKey);
    if (!dst.startsWith(path.join(STORE, bucketId) + path.sep))
      return send(res, 400, { message: "bad path" });
    const [row] =
      await sql`select metadata from storage.objects where bucket_id = ${bucketId} and name = ${sourceKey}`;
    if (!row || !fs.existsSync(src))
      return send(res, 400, {
        statusCode: "404",
        error: "not_found",
        message: "Object not found",
      });
    const [existing] =
      await sql`select id from storage.objects where bucket_id = ${bucketId} and name = ${destinationKey}`;
    if (existing)
      return send(res, 400, {
        statusCode: "409",
        error: "Duplicate",
        message: "The resource already exists",
      });
    try {
      await asUser(
        claims,
        (tx) =>
          tx`insert into storage.objects (bucket_id, name, metadata) values (${bucketId}, ${destinationKey}, ${sql.json(row.metadata)})`,
      );
    } catch (e) {
      return send(res, 400, {
        statusCode: "403",
        error: "Unauthorized",
        message: String(e.message),
      });
    }
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    return send(res, 200, { Key: `${bucketId}/${destinationKey}` });
  }
  // POST /object/list/:bucket
  if (parts[0] === "object" && parts[1] === "list" && req.method === "POST") {
    const claims = bearer(req) ?? { role: "anon" };
    const bucket = parts[2];
    const opts = JSON.parse((await readBody(req)).toString() || "{}");
    const prefix = opts.prefix ?? "";
    const rows = await asUser(
      claims,
      (tx) =>
        tx`select id, name, created_at, updated_at, metadata from storage.objects
         where bucket_id = ${bucket} and name like ${prefix + "%"} and name not like '__probe__/%'
         order by updated_at desc`,
    );
    return send(
      res,
      200,
      rows.filter((r) => !r.name.slice(prefix.length).includes("/")),
    );
  }
  // DELETE /object/:bucket  { prefixes }
  if (parts[0] === "object" && parts.length === 2 && req.method === "DELETE") {
    const claims = bearer(req);
    if (!claims)
      return send(res, 400, {
        statusCode: "403",
        error: "Unauthorized",
        message: "invalid JWT",
      });
    const bucket = parts[1];
    const { prefixes = [] } = JSON.parse(
      (await readBody(req)).toString() || "{}",
    );
    const rows = await asUser(
      claims,
      (tx) =>
        tx`delete from storage.objects where bucket_id = ${bucket} and name = any(${prefixes}) returning name`,
    );
    for (const r of rows)
      fs.rmSync(path.join(STORE, bucket, r.name), { force: true });
    return send(
      res,
      200,
      rows.map((r) => ({ name: r.name, bucket_id: bucket })),
    );
  }
  // GET /object/public/:bucket/:path
  if (
    parts[0] === "object" &&
    parts[1] === "public" &&
    (req.method === "GET" || req.method === "HEAD")
  ) {
    const bucket = parts[2];
    const name = parts.slice(3).join("/");
    const [row] =
      await sql`select o.metadata from storage.objects o join storage.buckets b on b.id = o.bucket_id
      where o.bucket_id = ${bucket} and o.name = ${name} and b.public`;
    const file = path.join(STORE, bucket, name);
    if (!row || !fs.existsSync(file))
      return send(res, 400, {
        statusCode: "404",
        error: "not_found",
        message: "Object not found",
      });
    res.writeHead(200, {
      ...CORS,
      "content-type": row.metadata?.mimetype ?? "application/octet-stream",
    });
    return res.end(req.method === "HEAD" ? undefined : fs.readFileSync(file));
  }
  return send(res, 404, {
    message: `storage: ${req.method} ${url.pathname} not emulated`,
  });
}

async function auth(req, res, url) {
  const route = url.pathname.slice("/auth/v1".length);
  if (route === "/token" && req.method === "POST") {
    const body = JSON.parse((await readBody(req)).toString() || "{}");
    const grant = url.searchParams.get("grant_type");
    if (grant === "password") {
      const u = USERS[body.email];
      if (!u || u.password !== body.password) {
        return send(res, 400, {
          code: 400,
          error_code: "invalid_credentials",
          msg: "Invalid login credentials",
        });
      }
      return send(res, 200, session(body.email));
    }
    if (grant === "refresh_token") {
      const email = String(body.refresh_token ?? "").split(":")[1];
      if (!USERS[email])
        return send(res, 400, {
          code: 400,
          error_code: "refresh_token_not_found",
          msg: "Invalid Refresh Token",
        });
      return send(res, 200, session(email));
    }
  }
  if (route === "/user" && req.method === "GET") {
    const claims = bearer(req);
    if (!claims?.email || !USERS[claims.email]) {
      return send(res, 403, {
        code: 403,
        error_code: "bad_jwt",
        msg: "invalid JWT",
      });
    }
    return send(res, 200, userOf(claims.email));
  }
  if (route === "/logout" && req.method === "POST") return send(res, 204);
  return send(res, 404, { msg: `auth: ${req.method} ${route} not emulated` });
}

function rest(req, res, url) {
  const up = http.request(
    {
      host: "127.0.0.1",
      port: 54340,
      path: url.pathname.slice("/rest/v1".length) + url.search,
      method: req.method,
      headers: { ...req.headers, host: "127.0.0.1:54340" },
    },
    (r) => {
      res.writeHead(r.statusCode ?? 502, { ...r.headers, ...CORS });
      r.pipe(res);
    },
  );
  up.on("error", (e) => send(res, 502, { message: String(e) }));
  req.pipe(up);
}

if (process.argv[2] === "sign") {
  // node gateway.mjs sign '{"role":"anon"}'  → a JWT for tests
  process.stdout.write(sign(JSON.parse(process.argv[3])));
  await sql.end();
} else {
  fs.mkdirSync(STORE, { recursive: true });
  http
    .createServer(async (req, res) => {
      const url = new URL(req.url, "http://127.0.0.1:54341");
      try {
        if (req.method === "OPTIONS") return send(res, 204);
        if (url.pathname.startsWith("/rest/v1")) return rest(req, res, url);
        if (url.pathname.startsWith("/auth/v1"))
          return await auth(req, res, url);
        if (url.pathname.startsWith("/storage/v1"))
          return await storage(req, res, url);
        return send(res, 404, { message: "not here" });
      } catch (e) {
        console.error(e);
        return send(res, 500, { message: String(e?.message ?? e) });
      } finally {
        console.log(req.method, url.pathname, res.statusCode);
      }
    })
    .listen(54341, "127.0.0.1", () => console.log("gateway on :54341"));
}
