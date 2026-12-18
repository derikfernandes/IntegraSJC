"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { instrumentLabel, TYPE_COLOR, TYPE_LABEL } from "@/lib/labels";

export type CatalogRow = {
  id: string;
  type: string;
  name: string;
  instrument?: string;
  code?: string;
  theme?: string;
  organizationId?: string;
  organization?: string;
  blockedForAnalysis?: boolean;
};

const PAGE = 40;

export function EntityCatalog({
  rows,
  types,
  instruments,
  organizations,
  initialQuery = "",
  initialType = "",
  initialInstrument = "",
}: {
  rows: CatalogRow[];
  types: string[];
  instruments: string[];
  organizations: { id: string; name: string }[];
  initialQuery?: string;
  initialType?: string;
  initialInstrument?: string;
}) {
  const [q, setQ] = useState(initialQuery);
  const [type, setType] = useState(initialType);
  const [inst, setInst] = useState(initialInstrument);
  const [org, setOrg] = useState("");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((row) => {
      if (type && row.type !== type) return false;
      if (inst && row.instrument !== inst) return false;
      if (org && row.organizationId !== org) return false;
      if (!n) return true;
      return `${row.name} ${row.code || ""} ${row.organization || ""} ${row.theme || ""} ${instrumentLabel(row.instrument)}`
        .toLowerCase()
        .includes(n);
    });
  }, [rows, q, type, inst, org]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const safePage = Math.min(page, pages - 1);
  const slice = filtered.slice(safePage * PAGE, safePage * PAGE + PAGE);

  return (
    <>
      <div className="toolbar">
        <input
          placeholder="Buscar por nome, código, tema ou organização"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
        />
        <select value={type} onChange={(e) => { setType(e.target.value); setPage(0); }}>
          <option value="">Todos os tipos</option>
          {types.map((item) => (
            <option key={item} value={item}>{TYPE_LABEL[item] || item}</option>
          ))}
        </select>
        <select value={inst} onChange={(e) => { setInst(e.target.value); setPage(0); }}>
          <option value="">Todos os instrumentos</option>
          {instruments.map((item) => (
            <option key={item} value={item}>{instrumentLabel(item)}</option>
          ))}
        </select>
        <select value={org} onChange={(e) => { setOrg(e.target.value); setPage(0); }}>
          <option value="">Todas as organizações</option>
          {organizations.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
        <span className="muted small">{filtered.length.toLocaleString("pt-BR")} registros</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Tipo</th>
              <th>Instrumento</th>
              <th>Código</th>
              <th>Organização</th>
              <th>Tema</th>
            </tr>
          </thead>
          <tbody>
            {slice.map((row) => (
              <tr key={row.id}>
                <td>
                  <Link className="name-cell" href={`/entidades/${encodeURIComponent(row.id)}`}>{row.name}</Link>
                  {row.blockedForAnalysis ? <> <span className="badge block">bloqueado</span></> : null}
                </td>
                <td className="type-cell">
                  <span className="swatch" style={{ background: TYPE_COLOR[row.type] || "#64748b", marginRight: 6 }} />
                  {TYPE_LABEL[row.type] || row.type}
                </td>
                <td className="small">{instrumentLabel(row.instrument)}</td>
                <td className="small">{row.code || "—"}</td>
                <td className="small">{row.organization || "—"}</td>
                <td className="small">{row.theme || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pager">
        <button type="button" className="btn" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>Anterior</button>
        <span className="small muted">Página {safePage + 1} de {pages}</span>
        <button type="button" className="btn" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)}>Próxima</button>
      </div>
    </>
  );
}
