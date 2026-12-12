import { APP_NAME, APP_VERSION } from "@/lib/constants";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-2 px-4 text-center">
      <h1 className="text-2xl font-bold">{APP_NAME}</h1>
      <p className="text-sm opacity-70">Aplikasi sedang disiapkan. Versi {APP_VERSION}</p>
    </main>
  );
}
