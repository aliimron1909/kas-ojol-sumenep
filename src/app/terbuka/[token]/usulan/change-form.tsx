"use client";

import { useActionState } from "react";
import type { FormState } from "../../../actions";
import { submitChangeRequestAction } from "./actions";

const initial: FormState = {};

export default function ChangeForm({ token, members }: { token: string; members: { id: number; nama: string }[] }) {
  const [state, action, pending] = useActionState(submitChangeRequestAction, initial);

  return (
    <form action={action} className="card flex flex-col gap-4 p-5">
      <input type="hidden" name="token" value={token} />
      <label className="flex flex-col gap-1 text-sm">
        Nama Anda sekarang
        <select name="memberId" required defaultValue="" className="field">
          <option value="" disabled>
            Pilih nama
          </option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nama}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Nama baru (kosongkan bila tidak diganti)
        <input name="nama" type="text" maxLength={60} autoComplete="off" className="field" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Nomor WhatsApp baru (kosongkan bila tidak diganti)
        <input name="whatsapp" type="tel" inputMode="tel" placeholder="08xxxxxxxxxx" className="field" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Catatan (boleh kosong)
        <input name="catatan" type="text" maxLength={200} className="field" />
      </label>
      {state.error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p role="status" className="text-sm" style={{ color: "var(--accent)" }}>
          {state.ok}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn">
        {pending ? "Mengirim..." : "Kirim usulan"}
      </button>
    </form>
  );
}
