"use client";

import { useState } from "react";

/** Foto profil dengan cadangan inisial bila belum ada foto. */
export default function UserAvatar({ userId, initials, size = 36, version = 0 }: { userId: number; initials: string; size?: number; version?: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className="avatar"
      style={{ height: size, width: size, overflow: "hidden", fontSize: size >= 56 ? "1.25rem" : undefined }}
    >
      {failed ? (
        initials
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/avatar/${userId}${version ? `?v=${version}` : ""}`}
          alt=""
          width={size}
          height={size}
          style={{ height: "100%", width: "100%", objectFit: "cover" }}
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
