"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import {
  createCvUpload,
  createMediaUpload,
  deleteMedia,
  type UploadTarget,
} from "@/server/actions/media";
import type { ActionResult } from "../../model/result";
import {
  CV_MAX_BYTES,
  MEDIA_MAX_BYTES,
  MEDIA_TYPES,
} from "../../model/schemas";
import { formatBytes } from "../../model/text";
import type { StoredFile } from "../../server/queries";
import { ConfirmButton } from "../ConfirmButton";
import { Button, Panel, buttonClass, cx } from "../primitives";
import { useToast } from "../providers";

/**
 * Sends a file to a signed upload URL (minted by a server action after
 * `requireAdmin()`); the bytes go straight to Storage.
 */
async function putFile(
  target: UploadTarget,
  file: File,
  opts: { upsert: boolean; cacheSeconds: number },
): Promise<string | null> {
  const res = await fetch(target.signedUrl, {
    method: "PUT",
    body: file,
    headers: {
      "content-type": file.type,
      "cache-control": `max-age=${opts.cacheSeconds}`,
      "x-upsert": String(opts.upsert),
    },
  });
  if (res.ok) return null;
  const text = await res.text().catch(() => "");
  return `Upload failed (${res.status}). ${text.slice(0, 200)}`;
}

function useUpload(
  mint: (file: File) => Promise<ActionResult<UploadTarget>>,
  opts: { upsert: boolean; cacheSeconds: number; done: string },
) {
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const run = async (file: File) => {
    setBusy(true);
    try {
      const target = await mint(file);
      if (!target.ok) {
        toast.error(target.error);
        return;
      }
      const error = await putFile(target.data, file, opts);
      if (error) {
        toast.error(error);
        return;
      }
      toast.ok(`${opts.done} ${target.data.path}`);
      router.refresh();
    } catch {
      toast.error("The upload did not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

/** A label styled as a button for a visually hidden file input before it. */
const UPLOAD_LABEL = cx(
  buttonClass("primary"),
  "cursor-pointer peer-disabled:cursor-wait peer-disabled:opacity-50",
  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2",
  "peer-focus-visible:outline-accent",
);

function CopyButton({ text, label }: { text: string; label: string }) {
  const toast = useToast();
  return (
    <Button
      small
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast.ok(`Copied ${label}.`);
        } catch {
          toast.error("Copy failed. Select the text instead.");
        }
      }}
    >
      Copy {label}
    </Button>
  );
}

/** Images in the `media` bucket: upload, list, copy URL, delete. */
export function MediaManager({ files }: { files: StoredFile[] }) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const router = useRouter();
  const upload = useUpload(
    (file) =>
      createMediaUpload({
        fileName: file.name,
        contentType: file.type as keyof typeof MEDIA_TYPES,
        size: file.size,
      }),
    { upsert: false, cacheSeconds: 31536000, done: "Uploaded" },
  );

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (!Object.hasOwn(MEDIA_TYPES, file.type)) {
      toast.error("Use PNG, JPEG, WebP, AVIF or GIF.");
      return;
    }
    if (file.size > MEDIA_MAX_BYTES) {
      toast.error(`Images are limited to ${formatBytes(MEDIA_MAX_BYTES)}.`);
      return;
    }
    void upload.run(file).then(() => {
      if (input.current) input.current.value = "";
    });
  };

  return (
    <Panel
      title="Images"
      actions={
        <>
          <input
            ref={input}
            id={inputId}
            type="file"
            accept={Object.keys(MEDIA_TYPES).join(",")}
            className="peer sr-only"
            disabled={upload.busy}
            onChange={(e) => pick(e.target.files?.[0])}
          />
          <label htmlFor={inputId} className={UPLOAD_LABEL}>
            {upload.busy ? "Uploading…" : "Upload image"}
          </label>
        </>
      }
    >
      <p className="mb-3 text-xs text-muted">
        Public bucket <code>media</code>. Files get a unique name, so URLs never
        change; to replace an image, upload a new one and point the content at
        it. Max {formatBytes(MEDIA_MAX_BYTES)}.
      </p>
      {files.length === 0 ? (
        <p className="text-sm text-muted">No images yet.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {files.map((f) => (
            <li
              key={f.path}
              className="flex min-w-0 flex-col gap-2 rounded-md border border-line bg-bg/40 p-2"
            >
              <div className="flex aspect-video items-center justify-center overflow-hidden rounded bg-bg">
                {/* Admin-only thumbnail of a public image; next/image adds nothing here. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={f.url}
                  alt={f.path}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <p
                className="truncate font-mono text-[11px] text-ink"
                title={f.path}
              >
                {f.path}
              </p>
              <p className="text-[11px] text-muted">
                {formatBytes(f.size)}
                {f.updatedAt
                  ? ` · ${new Date(f.updatedAt).toLocaleString()}`
                  : ""}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <CopyButton text={f.url} label="URL" />
                <CopyButton text={f.path} label="path" />
                <ConfirmButton
                  label="Delete"
                  title={`Delete ${f.path}?`}
                  body="Anything that still links to this URL will show a broken image."
                  run={() => deleteMedia({ path: f.path })}
                  onDone={() => router.refresh()}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** Replaces the PDF at the profile's CV path (same URL, new file). */
export function CvUploader({
  cvPath,
  current,
}: {
  cvPath: string;
  current: StoredFile | null;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const upload = useUpload(
    (file) =>
      createCvUpload({ contentType: "application/pdf", size: file.size }),
    // Same URL after a replace: keep CDN caching short.
    { upsert: true, cacheSeconds: 300, done: "CV replaced:" },
  );

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (file.type !== "application/pdf") {
      toast.error("The CV must be a PDF.");
      return;
    }
    if (file.size > CV_MAX_BYTES) {
      toast.error(`The CV is limited to ${formatBytes(CV_MAX_BYTES)}.`);
      return;
    }
    void upload.run(file).then(() => {
      if (input.current) input.current.value = "";
    });
  };

  return (
    <Panel
      title="CV"
      actions={
        <>
          <input
            ref={input}
            id={inputId}
            type="file"
            accept="application/pdf"
            className="peer sr-only"
            disabled={upload.busy}
            onChange={(e) => pick(e.target.files?.[0])}
          />
          <label htmlFor={inputId} className={UPLOAD_LABEL}>
            {upload.busy ? "Uploading…" : "Replace CV (PDF)"}
          </label>
        </>
      }
    >
      <div className="flex flex-col gap-1 text-sm">
        <p>
          <span className="text-muted">File:</span>{" "}
          <code className="font-mono text-ink">documents/{cvPath}</code>
        </p>
        {current ? (
          <>
            <p className="text-muted">
              {formatBytes(current.size)}
              {current.updatedAt
                ? `, updated ${new Date(current.updatedAt).toLocaleString()}`
                : ""}
            </p>
            <p>
              <a
                href={current.url}
                target="_blank"
                rel="noreferrer"
                className="text-accent underline"
              >
                Open the current CV
              </a>
            </p>
          </>
        ) : (
          <p className="text-warn">No file at this path yet.</p>
        )}
        <p className="mt-2 text-xs text-muted">
          The site serves it at /cv.pdf. Browsers and the CDN may keep the old
          file for a few minutes after a replace.
        </p>
      </div>
    </Panel>
  );
}
