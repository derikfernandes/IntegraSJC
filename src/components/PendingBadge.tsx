"use client";

import { useEffect, useState } from "react";

const KEY = "integra-validacao-v2";

export function PendingBadge({ ids }: { ids: string[] }) {
  const [pending, setPending] = useState(ids.length);

  useEffect(() => {
    function read() {
      try {
        const raw = localStorage.getItem(KEY);
        if (!raw) {
          setPending(ids.length);
          return;
        }
        const store = JSON.parse(raw) as Record<string, { decision?: string }>;
        setPending(ids.filter((id) => (store[id]?.decision || "pendente") === "pendente").length);
      } catch {
        setPending(ids.length);
      }
    }
    read();
    window.addEventListener("storage", read);
    window.addEventListener("integra-validacao", read);
    return () => {
      window.removeEventListener("storage", read);
      window.removeEventListener("integra-validacao", read);
    };
  }, [ids]);

  if (pending <= 0) return null;
  return <span className="nav-count">{pending}</span>;
}
