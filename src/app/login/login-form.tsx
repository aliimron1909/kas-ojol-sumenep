"use client";

import { useActionState } from "react";
import { loginAction, type FormState } from "../actions";

const initial: FormState = {};

export default function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initial);

  return (
    <form action={action} className="card flex flex-col gap-4 p-6">
      <label className="flex flex-col gap-1 text-sm">
        Username / Kode Akses
        <input
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          required
          className="field"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Kata sandi
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="field"
        />
      </label>
      {state.error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn">
        {pending ? "Memeriksa..." : "Masuk"}
      </button>
    </form>
  );
}
