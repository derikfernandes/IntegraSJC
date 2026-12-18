"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { PendingBadge } from "./PendingBadge";

export function Header({ queueIds }: { queueIds: string[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const query = q.trim();
    if (!query) return;
    router.push(`/entidades?q=${encodeURIComponent(query)}`);
  }

  return (
    <header className="topbar">
      <div className="org-chip">
        <small>Organização</small>
        <strong>Prefeitura de São José dos Campos</strong>
      </div>
      <form className="top-search" onSubmit={onSubmit}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar indicador, pergunta, organização ou conceito"
          aria-label="Busca geral"
        />
      </form>
      <div className="top-actions">
        <Link className="btn" href="/validacao">
          Validação
          <PendingBadge ids={queueIds} />
        </Link>
        <Link className="btn primary" href="/">
          Abrir grafo
        </Link>
      </div>
    </header>
  );
}
