"use client";

import { useActionState } from "react";
import { setMonthlyAmountAction } from "../app/nominal-actions";
import type { FormState } from "../app/actions";

const initial: FormState = {};

export default function MonthlyAmountCard({ amount }: { amount: number }) {
  const [state, action, pending] = useActionState(setMonthlyAmountAction, initial);
  return (
    <form action={action} className="card flex flex-col gap-2 p-4 text-sm">
      <h2 className="font-semibold">Nominal iuran bulanan</h2>
      <p className="text-xs opacity-70">
        Dipakai untuk menghitung tunggakan dan isian awal pencatatan. Iuran yang sudah tercatat tidak berubah. Perubahan tercatat di log audit.
      </p>
      <div className="flex gap-2">
        <input name="nominal" inputMode="numeric" defaultValue={String(amount)} aria-label="Nominal iuran (Rp)" className="field flex-1" />
        <button type="submit" disabled={pending} className="btn-small">
          {pending ? "Menyimpan..." : "Simpan"}
        </button>
      </div>
      {state.error ? (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
      {state.ok ? <p className="text-xs text-emerald-700 dark:text-emerald-400">{state.ok}</p> : null}
    </form>
  );
}
