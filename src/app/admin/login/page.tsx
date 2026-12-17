import type { Metadata } from "next";
import { connection } from "next/server";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  // Auth pages are never prerendered or CDN-cached.
  await connection();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-bg p-4">
      <div className="flex w-full max-w-sm flex-col gap-5 rounded-lg border border-line bg-surface p-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-sm font-bold tracking-[0.1em] text-accent">
            KAZEOS ADMIN
          </h1>
          <p className="text-xs text-muted">Sign in to edit the site.</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
