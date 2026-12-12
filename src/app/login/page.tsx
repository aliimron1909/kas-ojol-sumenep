import { redirect } from "next/navigation";
import { getSession } from "../../lib/auth";
import { APP_NAME } from "../../lib/constants";
import LoginForm from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getSession()) redirect("/");

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold">{APP_NAME}</h1>
        <p className="mt-1 text-sm opacity-70">Masuk untuk melihat kas</p>
      </div>
      <LoginForm />
    </main>
  );
}
