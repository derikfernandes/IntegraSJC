"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Row = {
  id: string;
  type: string;
  name?: string;
  instrument?: string;
  code?: string;
  theme?: string | null;
  organization?: string | null;
  blockedForAnalysis?: boolean;
};

export function EntityCatalog({
  rows,
  types,
  instruments,
}: {
  rows: Row[];
  types: string[];
  instruments: string[];
}) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [inst, setInst] = useState("");
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (type && r.type !== type) return false;
      if (inst && r.instrument !== inst) return false;
      if (!n) return true;
      return `${r.id} ${r.name || ""} ${r.code || ""}`.toLowerCase().includes(n);
    });
  }, [rows, q, type, inst]);

  return (
    <>
      <div className="filters">
        <input placeholder="Buscar nome, código ou id" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Todos os tipos</option>
          {types.map((t) => (
            <option key={t} value={t}>{({ Acao: "Ação", Comentario: "Comentário", Organizacao: "Organização", Estrategia: "Estratégia", Perspectiva: "Perspectiva" } as Record<string, string>)[t] || t}</option>
          ))}
        </select>
        <select value={inst} onChange={(e) => setInst(e.target.value)}>
          <option value="">Todos os instrumentos</option>
          {instruments.map((t) => (
            <option key={t} value={t}>{t.replace("inst:", "")}</option>
          ))}
        </select>
        <span className="muted small">{filtered.length} registros</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tipo</th>
              <th>Código</th>
              <th>Nome</th>
              <th>Instrumento</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 250).map((r) => (
              <tr key={r.id}>
                <td>{r.type}{r.blockedForAnalysis ? <> <span className="badge block">bloqueado</span></> : null}</td>
                <td className="small">{r.code || "—"}</td>
                <td>
                  <Link href={`/entidades/${encodeURIComponent(r.id)}`}>{r.name || r.id}</Link>
                </td>
                <td className="small">{r.instrument ? r.instrument.replace("inst:", "") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length > 250 && <p className="muted small">Mostrando 250 de {filtered.length}. Refine a busca.</p>}
    </>
  );
}
