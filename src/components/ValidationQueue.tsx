"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const REL_LABEL: Record<string, string> = {
  equivalencia_parcial: "Equivalência parcial",
  contribuicao: "Contribuição",
  relacao_tematica: "Relação temática",
  contradicao_descricao: "Contradição de descrição",
  candidato_gemeo: "Candidato a gêmeo",
  evidencia_insuficiente: "Evidência insuficiente",
};
const STATUS_LABEL: Record<string, string> = {
  pendente: "Pendentes",
  aceita: "Aceitas",
  rejeitada: "Rejeitadas",
  reclassificada: "Reclassificadas",
};
const STATUS_ITEM: Record<string, string> = {
  pendente: "Pendente",
  aceita: "Aceita",
  rejeitada: "Rejeitada",
  reclassificada: "Reclassificada",
};

type Item = {
  id: string;
  from: string;
  to: string;
  fromLabel: string;
  toLabel: string;
  type: string;
  origin: string;
  justification: string;
  confidence: number | null;
};

type Decision = "pendente" | "aceita" | "rejeitada" | "reclassificada";

const KEY = "integra-validacao-v1";

export function ValidationQueue({ items }: { items: Item[] }) {
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [filter, setFilter] = useState<Decision | "todas">("pendente");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setDecisions(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);

  function save(next: Record<string, Decision>) {
    setDecisions(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  }

  const rows = useMemo(() => {
    return items.filter((it) => {
      const st = decisions[it.id] || "pendente";
      return filter === "todas" ? true : st === filter;
    });
  }, [items, decisions, filter]);

  const counts = useMemo(() => {
    const c = { pendente: 0, aceita: 0, rejeitada: 0, reclassificada: 0 };
    for (const it of items) {
      const st = decisions[it.id] || "pendente";
      c[st] += 1;
    }
    return c;
  }, [items, decisions]);

  return (
    <>
      <div className="grid cards">
        {Object.entries(counts).map(([k, v]) => (
          <div className="card" key={k}>
            <div className="k">{STATUS_LABEL[k] || k}</div>
            <div className="v">{v}</div>
          </div>
        ))}
      </div>
      <div className="filters">
        <select value={filter} onChange={(e) => setFilter(e.target.value as Decision | "todas")}>
          <option value="pendente">Pendentes</option>
          <option value="aceita">Aceitas</option>
          <option value="rejeitada">Rejeitadas</option>
          <option value="reclassificada">Reclassificadas</option>
          <option value="todas">Todas</option>
        </select>
        <span className="muted small">
          As decisões ficam neste navegador. Relação inferida continua inferida mesmo depois de aceita.
        </span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Relação</th>
              <th>Justificativa</th>
              <th>Decisão</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 120).map((it) => {
              const st = decisions[it.id] || "pendente";
              return (
                <tr key={it.id}>
                  <td className="small">
                    <div>{REL_LABEL[it.type] || it.type} · {it.origin}</div>
                    <div>{it.fromLabel}</div>
                    <div>{it.toLabel}</div>
                    <Link href={`/gemeos/comparar?a=${encodeURIComponent(it.from)}&b=${encodeURIComponent(it.to)}`}>Comparar</Link>
                    {it.confidence != null && <div className="muted">confiança {it.confidence}</div>}
                  </td>
                  <td className="small">{it.justification}</td>
                  <td>
                    <div className="small"><strong>{STATUS_ITEM[st] || st}</strong></div>
                    <div className="filters">
                      <button className="ok" aria-pressed={st === "aceita"} onClick={() => save({ ...decisions, [it.id]: "aceita" })}>Aceitar</button>
                      <button className="danger" aria-pressed={st === "rejeitada"} onClick={() => save({ ...decisions, [it.id]: "rejeitada" })}>Rejeitar</button>
                      <button className="secondary" aria-pressed={st === "reclassificada"} onClick={() => save({ ...decisions, [it.id]: "reclassificada" })}>Reclassificar</button>
                      {st !== "pendente" && (
                        <button className="secondary" onClick={() => {
                          const next = { ...decisions };
                          delete next[it.id];
                          save(next);
                        }}>Voltar a pendente</button>
                      )}
                    </div>
                    {it.type === "evidencia_insuficiente" && (
                      <p className="muted small">Aceitar aqui registra a leitura humana. Não transforma o par em equivalência confirmada.</p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > 120 && <p className="muted small">Mostrando 120 de {rows.length}.</p>}
    </>
  );
}
