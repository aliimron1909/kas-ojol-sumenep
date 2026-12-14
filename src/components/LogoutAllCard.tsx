"use client";

import { useActionState } from "react";
import type { FormState } from "../app/actions";
import { logoutAllAction } from "../app/keluar-semua-actions";

const initial: FormState = {};

export default function LogoutAllCard() {
  const [state, action, pending] = useActionState(logoutAllAction, initial);
  return (
    <form
      action={action}
      className="card flex flex-col gap-2 p-4 text-sm"
      onSubmit={(e) => {
        if (!window.confirm("Keluarkan akun ini dari semua perangkat lain? Perangkat ini tetap masuk.")) e.preventDefault();
      }}
    >
      <h2 className="font-semibold">Keluar dari semua perangkat</h2>
      <p className="text-xs opacity-70">Gunakan bila HP hilang atau akun terbuka di perangkat lain. Perangkat ini tidak ikut keluar.</p>
      {state.error ? (
        <p role="alert" className="text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
      {state.ok ? <p className="text-emerald-700 dark:text-emerald-400">{state.ok}</p> : null}
      <button type="submit" disabled={pending} className="btn-ghost self-start">
        {pending ? "Memproses..." : "Keluar dari semua perangkat"}
      </button>
    </form>
  );
}
