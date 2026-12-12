"use client";

import { useActionState } from "react";
import type { FormState } from "../actions";
import { changePasswordAction } from "./actions";

const initial: FormState = {};

export default function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, initial);

  return (
    <form action={action} className="card flex flex-col gap-4 p-6">
      <label className="flex flex-col gap-1 text-sm">
        Kata sandi lama
        <input name="oldPassword" type="password" autoComplete="current-password" required className="field" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Kata sandi baru (minimal 8 karakter)
        <input name="newPassword" type="password" autoComplete="new-password" required className="field" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Ulangi kata sandi baru
        <input name="confirm" type="password" autoComplete="new-password" required className="field" />
      </label>
      {state.error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
      {state.ok ? <p className="text-sm text-emerald-700 dark:text-emerald-400">{state.ok}</p> : null}
      <button type="submit" disabled={pending} className="btn">
        {pending ? "Menyimpan..." : "Simpan kata sandi"}
      </button>
    </form>
  );
}
