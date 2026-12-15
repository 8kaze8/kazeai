import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import type { PublishState } from "../model/entities";

/*
 * Small, hook-free building blocks (usable from Server and Client
 * Components). Native elements only: they are accessible by default.
 */

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-ink hover:bg-accent/85 border border-transparent",
  secondary: "bg-raised text-ink border border-line hover:border-accent/60",
  ghost: "text-muted hover:text-ink border border-transparent",
  danger:
    "bg-transparent text-danger border border-danger/50 hover:bg-danger/10",
};

export function buttonClass(variant: Variant = "secondary", small = false) {
  return cx(
    "inline-flex items-center justify-center gap-1.5 rounded-md font-medium",
    "transition-colors disabled:cursor-not-allowed disabled:opacity-50",
    small ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-sm",
    VARIANTS[variant],
  );
}

export function Button({
  variant = "secondary",
  small = false,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  small?: boolean;
}) {
  return (
    <button
      type={type}
      className={cx(buttonClass(variant, small), className)}
      {...props}
    />
  );
}

type Tone = "neutral" | "ok" | "warn" | "danger" | "accent";

const TONES: Record<Tone, string> = {
  neutral: "border-line text-muted",
  ok: "border-ok/40 text-ok",
  warn: "border-warn/40 text-warn",
  danger: "border-danger/40 text-danger",
  accent: "border-accent/40 text-accent",
};

export function Badge({
  tone = "neutral",
  children,
  title,
}: {
  tone?: Tone;
  children: ReactNode;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cx(
        "inline-flex items-center rounded border px-1.5 py-0.5 text-[11px]",
        "leading-none font-medium whitespace-nowrap",
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Panel({
  title,
  actions,
  children,
  className,
  ...props
}: Omit<HTMLAttributes<HTMLElement>, "title"> & {
  title?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section
      className={cx(
        "min-w-0 rounded-lg border border-line bg-surface",
        className,
      )}
      {...props}
    >
      {title || actions ? (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5 md:px-4">
          {title ? (
            <h2 className="text-sm font-semibold text-ink">{title}</h2>
          ) : null}
          {actions ? (
            <div className="flex flex-wrap items-center gap-2">{actions}</div>
          ) : null}
        </header>
      ) : null}
      <div className="p-3 md:p-4">{children}</div>
    </section>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-2 md:mb-6">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-ink md:text-xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-1 text-sm text-muted">{description}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}

const PUBLISH_TONES: Record<PublishState, Tone> = {
  missing: "danger",
  draft: "warn",
  scheduled: "accent",
  live: "ok",
};

/** Publication state of one translation, as a badge. */
export function PublishBadge({
  state,
  title,
}: {
  state: PublishState;
  title?: string;
}) {
  return (
    <Badge tone={PUBLISH_TONES[state]} title={title}>
      {state}
    </Badge>
  );
}
