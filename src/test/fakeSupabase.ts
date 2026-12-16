/**
 * A recording stand-in for the Supabase client in unit tests. Every query
 * builder call is chainable; awaiting it asks `respond(op)` for the result.
 * Storage and RPC calls are recorded the same way.
 */

export type Op = {
  kind: "query" | "rpc" | "storage";
  /** Table, RPC name or bucket. */
  target: string;
  /** select | insert | update | upsert | delete | <rpc> | <storage method> */
  action: string;
  payload?: unknown;
  options?: unknown;
  columns?: string;
  filters: [string, string, unknown][];
};

export type Reply = {
  data: unknown;
  error: null | { code?: string; message: string; details?: string };
};
export type Responder = (op: Op) => Reply | undefined;

const ok = (data: unknown): Reply => ({ data, error: null });

/** Sensible defaults: writes report one affected row, reads none. */
function defaultReply(op: Op): Reply {
  if (op.kind === "rpc") return ok(null);
  if (op.kind === "storage") {
    if (op.action === "createSignedUploadUrl") {
      const path = String(op.payload);
      return ok({
        signedUrl: `https://db.test/storage/v1/object/upload/sign/${op.target}/${path}?token=t`,
        path,
        token: "t",
      });
    }
    if (op.action === "remove") return ok([{ name: "x" }]);
    return ok([]);
  }
  if (op.action === "select") return ok([]);
  return ok([{ id: "00000000-0000-4000-8000-000000000001", key: "k" }]);
}

export function fakeSupabase(respond: Responder = () => undefined) {
  const ops: Op[] = [];
  const answer = (op: Op) => {
    ops.push(op);
    return respond(op) ?? defaultReply(op);
  };

  const from = (table: string) => {
    const op: Op = {
      kind: "query",
      target: table,
      action: "select",
      filters: [],
    };
    let chosen = false;
    const builder = {
      select(columns?: string) {
        if (!chosen) op.action = "select";
        op.columns = columns;
        return builder;
      },
      insert(payload: unknown) {
        chosen = true;
        op.action = "insert";
        op.payload = payload;
        return builder;
      },
      update(payload: unknown) {
        chosen = true;
        op.action = "update";
        op.payload = payload;
        return builder;
      },
      upsert(payload: unknown, options?: unknown) {
        chosen = true;
        op.action = "upsert";
        op.payload = payload;
        op.options = options;
        return builder;
      },
      delete() {
        chosen = true;
        op.action = "delete";
        return builder;
      },
      eq(column: string, value: unknown) {
        op.filters.push([column, "eq", value]);
        return builder;
      },
      not(column: string, operator: string, value: unknown) {
        op.filters.push([column, `not.${operator}`, value]);
        return builder;
      },
      order() {
        return builder;
      },
      limit() {
        return builder;
      },
      then<T>(resolve: (r: Reply) => T, reject?: (e: unknown) => T) {
        try {
          return Promise.resolve(resolve(answer(op)));
        } catch (e) {
          return reject ? Promise.resolve(reject(e)) : Promise.reject(e);
        }
      },
    };
    return builder;
  };

  const client = {
    from,
    rpc: (name: string, args: unknown) =>
      Promise.resolve(
        answer({
          kind: "rpc",
          target: name,
          action: name,
          payload: args,
          filters: [],
        }),
      ),
    storage: {
      from: (bucket: string) => ({
        createSignedUploadUrl: (path: string, options?: unknown) =>
          Promise.resolve(
            answer({
              kind: "storage",
              target: bucket,
              action: "createSignedUploadUrl",
              payload: path,
              options,
              filters: [],
            }),
          ),
        remove: (paths: string[]) =>
          Promise.resolve(
            answer({
              kind: "storage",
              target: bucket,
              action: "remove",
              payload: paths,
              filters: [],
            }),
          ),
      }),
    },
  };
  return { client, ops };
}
