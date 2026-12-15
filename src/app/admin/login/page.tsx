import type { Metadata } from "next";
import { connection } from "next/server";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  // Auth pages are never prerendered or CDN-cached.
  await connection();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-xl font-semibold">KazeOS Admin</h1>
      <LoginForm />
    </main>
  );
}
