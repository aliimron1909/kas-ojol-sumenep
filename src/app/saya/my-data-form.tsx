"use client";

import { useActionState } from "react";
import type { FormState } from "../actions";
import { submitMyDataAction } from "./actions";

const initial: FormState = {};

export default function MyDataForm({ nama, whatsapp, pendingText }: { nama: string; whatsapp: string; pendingText: string | null }) {
  const [state, action, pending] = useActionState(submitMyDataAction, initial);
  return (
    <form action={action} className="card flex flex-col gap-3 p-4">
      <h2 className="text-sm font-semibold">Data diri</h2>
      <p className="text-xs opacity-70">Isi nama sesuai KTP dan nomor WhatsApp aktif. Data di daftar anggota berubah setelah disetujui pengurus.</p>
      <label className="text-xs opacity-70">
        Nama sesuai KTP
        <input name="nama" defaultValue={nama} required minLength={2} maxLength={60} autoComplete="name" className="field mt-1" />
      </label>
      <label className="text-xs opacity-70">
        Nomor WhatsApp
        <input name="whatsapp" defaultValue={whatsapp} required inputMode="tel" placeholder="08xxxxxxxxxx" autoComplete="tel" className="field mt-1" />
      </label>
      {pendingText ? <p className="text-xs text-amber-700 dark:text-amber-400">{pendingText}</p> : null}
      {state.error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
      {state.ok ? <p className="text-sm text-emerald-700 dark:text-emerald-400">{state.ok}</p> : null}
      <button type="submit" disabled={pending || !!pendingText} className="btn">
        {pending ? "Mengirim..." : "Ajukan perubahan"}
      </button>
    </form>
  );
}
