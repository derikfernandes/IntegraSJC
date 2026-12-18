"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { QueueItem } from "@/lib/queue-model";
import { ORIGIN_LABEL, REL_LABEL, STATUS_LABEL, TYPE_LABEL } from "@/lib/labels";

type Decision = "pendente" | "aceita" | "rejeitada" | "corrigida";

type Stored = {
  decision: Decision;
  correctedType?: string;
  note?: string;
};

const KEY = "integra-validacao-v2";
const LEGACY = "integra-validacao-v1";

const CORRECTABLE = [
  "candidato_gemeo",
  "evidencia_insuficiente",
  "equivalencia_parcial",
  "equivalencia",
  "contribuicao",
  "relacao_tematica",
  "contradicao_descricao",
  "decomposicao",
  "dependencia",
  "mensuracao",
];

export function ValidationWorkspace({
  items,
  initialId,
}: {
  items: QueueItem[];
  initialId?: string;
}) {
  const [store, setStore] = useState<Record<string, Stored>>({});
  const [filter, setFilter] = useState<Decision | "todas">("pendente");
  const [selectedId, setSelectedId] = useState(initialId || items[0]?.id || "");
  const [correcting, setCorrecting] = useState(false);
  const [correctedType, setCorrectedType] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        setStore(JSON.parse(raw));
        return;
      }
      const legacy = localStorage.getItem(LEGACY);
      if (!legacy) return;
      const parsed = JSON.parse(legacy) as Record<string, string>;
      const migrated: Record<string, Stored> = {};
      for (const [id, decision] of Object.entries(parsed)) {
        migrated[id] = { decision: decision === "reclassificada" ? "corrigida" : (decision as Decision) };
      }
      setStore(migrated);
      localStorage.setItem(KEY, JSON.stringify(migrated));
    } catch {
      /* ignore */
    }
  }, []);

  function save(next: Record<string, Stored>) {
    setStore(next);
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("integra-validacao"));
  }

  function decisionOf(id: string): Decision {
    return store[id]?.decision || "pendente";
  }

  const counts = useMemo(() => {
    const c = { pendente: 0, aceita: 0, rejeitada: 0, corrigida: 0 };
    for (const item of items) {
      const decision = store[item.id]?.decision || "pendente";
      c[decision] += 1;
    }
    return c;
  }, [items, store]);

  const rows = useMemo(() => {
    return items.filter((item) => {
      const decision = store[item.id]?.decision || "pendente";
      return filter === "todas" ? true : decision === filter;
    });
  }, [items, store, filter]);

  const selected = items.find((item) => item.id === selectedId) || rows[0] || items[0];
  const selectedDecision = selected ? decisionOf(selected.id) : "pendente";
  const stored = selected ? store[selected.id] : undefined;

  useEffect(() => {
    if (!selected) return;
    setCorrecting(false);
    setCorrectedType(store[selected.id]?.correctedType || selected.type);
    setNote(store[selected.id]?.note || "");
    // Reset the correction form only when the selected item changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  function decide(decision: Decision, extra?: Partial<Stored>) {
    if (!selected) return;
    save({
      ...store,
      [selected.id]: { decision, ...extra },
    });
    setCorrecting(false);
    if (filter === "pendente") {
      const next = rows.find((item) => item.id !== selected.id);
      if (next) setSelectedId(next.id);
    }
  }

  return (
    <>
      <div className="metrics">
        {(
          [
            ["pendente", "Pendentes", counts.pendente, "aguardam leitura"],
            ["aceita", "Aceitas", counts.aceita, "neste navegador"],
            ["rejeitada", "Rejeitadas", counts.rejeitada, "recusadas aqui"],
            ["corrigida", "Corrigidas", counts.corrigida, "tipo ajustado"],
          ] as const
        ).map(([key, label, value, hint]) => (
          <button
            key={key}
            type="button"
            className={`metric ${key === "pendente" ? "rose" : key === "aceita" ? "teal" : "slate"}`}
            onClick={() => setFilter(key)}
          >
            <div className="k">{label}</div>
            <div className="v">{value}</div>
            <div className="h">{hint}</div>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <select value={filter} onChange={(e) => setFilter(e.target.value as Decision | "todas")}>
          <option value="pendente">Pendentes</option>
          <option value="aceita">Aceitas</option>
          <option value="rejeitada">Rejeitadas</option>
          <option value="corrigida">Corrigidas</option>
          <option value="todas">Todas</option>
        </select>
        <span className="muted small">
          {rows.length} itens nesta lista. As decisões ficam neste navegador. O JSON preserva o estado inicial.
          Relação inferida continua inferida depois de aceita.
        </span>
      </div>

      <div className="review">
        <div className="panel queue-list">
          {rows.length === 0 ? <p className="note" style={{ padding: 12 }}>Nenhum item neste filtro.</p> : null}
          {rows.map((item) => {
            const st = decisionOf(item.id);
            return (
              <button
                key={item.id}
                type="button"
                className={selected?.id === item.id ? "queue-item active" : "queue-item"}
                onClick={() => setSelectedId(item.id)}
              >
                <span className={`badge ${st === "pendente" ? "pending" : st === "aceita" ? "ok" : st === "rejeitada" ? "block" : "warn"}`}>
                  {STATUS_LABEL[st] || st}
                </span>
                <span className={`badge ${item.origin === "documentada" ? "doc" : "inf"}`}>
                  {ORIGIN_LABEL[item.origin] || item.origin}
                </span>
                <strong>{REL_LABEL[item.type] || item.type}</strong>
                <div className="small">{item.from.instrument || "Sem instrumento"}{item.from.code ? ` · ${item.from.code}` : ""} · {item.from.name}</div>
                <div className="small muted">{item.to.instrument || "Sem instrumento"}{item.to.code ? ` · ${item.to.code}` : ""} · {item.to.name}</div>
              </button>
            );
          })}
        </div>

        <div className="panel review-detail">
          {!selected ? (
            <p className="muted">Selecione um item da fila.</p>
          ) : (
            <>
              <div className="small muted">
                {selectedDecision === "pendente" ? "Item pendente de validação humana" : `Decisão registrada: ${STATUS_LABEL[selectedDecision] || selectedDecision}`}
              </div>
              <h2 style={{ margin: "4px 0 8px", fontSize: 20 }}>{REL_LABEL[selected.type] || selected.type}</h2>
              <div>
                <span className={`badge ${selectedDecision === "pendente" ? "pending" : selectedDecision === "aceita" ? "ok" : "warn"}`}>
                  {STATUS_LABEL[selectedDecision] || selectedDecision}
                </span>
                <span className={`badge ${selected.origin === "documentada" ? "doc" : "inf"}`}>
                  {ORIGIN_LABEL[selected.origin] || selected.origin}
                </span>
                <span className="badge">status no JSON: {selected.status}</span>
                {selected.confidence != null ? <span className="badge">confiança {selected.confidence}</span> : null}
                {selected.similarity != null ? <span className="badge">similaridade {selected.similarity}</span> : null}
              </div>

              <div className="pair">
                {[selected.from, selected.to].map((side) => (
                  <div className="card" key={side.id}>
                    <div className="small muted">{TYPE_LABEL[side.type] || side.type}</div>
                    <strong>{side.name}</strong>
                    <div className="small">
                      {side.instrument || "instrumento não informado"}
                      {side.code ? ` · ${side.code}` : ""}
                    </div>
                    <Link href={`/entidades/${encodeURIComponent(side.id)}`}>Abrir ficha</Link>
                  </div>
                ))}
              </div>

              <h3>Justificativa</h3>
              <p>{selected.justification}</p>
              {selected.origin === "inferida" ? (
                <p className="note">Esta relação é inferida. Aceitar a leitura humana não a transforma em vínculo documentado nem em equivalência confirmada.</p>
              ) : null}
              {selected.type === "evidencia_insuficiente" ? (
                <p className="note">Aceitar registra que a pessoa leu o par. Não confirma equivalência.</p>
              ) : null}

              <h3>Evidência</h3>
              {selected.evidence.length === 0 ? <p className="muted">Nenhuma evidência de registro foi ligada a esta relação.</p> : null}
              {selected.evidence.map((ev) => (
                <div className="evidence" key={ev.id}>
                  {ev.file ? (
                    <>
                      <strong>{ev.file}</strong>
                      <div className="small">aba {ev.sheet} · linha {ev.row}</div>
                      {ev.excerpt ? <div className="small">{ev.excerpt}</div> : <div className="small muted">O registro não traz texto de descrição neste recorte.</div>}
                    </>
                  ) : (
                    <div className="small">Registro {ev.id} não foi encontrado na carga.</div>
                  )}
                </div>
              ))}

              {stored?.correctedType && stored.correctedType !== selected.type ? (
                <p className="small">
                  Correção registrada: {REL_LABEL[selected.type] || selected.type} → {REL_LABEL[stored.correctedType] || stored.correctedType}
                  {stored.note ? ` · ${stored.note}` : ""}
                </p>
              ) : null}

              <div className="actions">
                <button type="button" className="btn ok" onClick={() => decide("aceita")}>Aceitar</button>
                <button type="button" className="btn danger" onClick={() => decide("rejeitada")}>Rejeitar</button>
                <button type="button" className="btn warn" onClick={() => setCorrecting(true)}>Corrigir</button>
                {selectedDecision !== "pendente" ? (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      const next = { ...store };
                      delete next[selected.id];
                      save(next);
                    }}
                  >
                    Voltar a pendente
                  </button>
                ) : null}
                <Link className="btn" href={`/gemeos/comparar?a=${encodeURIComponent(selected.from.id)}&b=${encodeURIComponent(selected.to.id)}`}>
                  Comparar lado a lado
                </Link>
                <Link className="btn" href={`/?id=${encodeURIComponent(selected.from.id)}`}>Ver no grafo</Link>
              </div>

              {correcting ? (
                <div className="card stack" style={{ marginTop: 12 }}>
                  <strong>Corrigir classificação</strong>
                  <p className="note">A correção fica registrada nesta revisão. O tipo gravado no JSON não é alterado por esta tela.</p>
                  <label className="field-label" htmlFor="tipo-corrigido">Tipo corrigido</label>
                  <select id="tipo-corrigido" value={correctedType} onChange={(e) => setCorrectedType(e.target.value)}>
                    {CORRECTABLE.map((type) => (
                      <option key={type} value={type}>{REL_LABEL[type] || type}</option>
                    ))}
                  </select>
                  <label className="field-label" htmlFor="nota-correcao">Justificativa da correção</label>
                  <textarea id="nota-correcao" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
                  <div className="actions">
                    <button
                      type="button"
                      className="btn primary"
                      disabled={!note.trim() || !correctedType}
                      onClick={() => decide("corrigida", { correctedType, note: note.trim() })}
                    >
                      Registrar correção
                    </button>
                    <button type="button" className="btn" onClick={() => setCorrecting(false)}>Cancelar</button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </>
  );
}
