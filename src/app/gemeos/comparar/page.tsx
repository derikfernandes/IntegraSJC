import Link from "next/link";
import { db, INSTRUMENT_LABEL, labelOf, REL_LABEL, TYPE_LABEL } from "@/lib/data";
import type { Entity } from "@/lib/types";

function Panel({ e }: { e: Entity | undefined }) {
  const data = db();
  if (!e) return <div className="card">Entidade não encontrada.</div>;
  const results = data.resultsByIndicator.get(e.id) || [];
  return (
    <div className="card">
      <div className="small muted">{TYPE_LABEL[e.type] || e.type}{e.instrument ? ` · ${INSTRUMENT_LABEL[e.instrument] || e.instrument}` : ""}{e.code ? ` · ${e.code}` : ""}</div>
      <h2>{e.name || e.id}</h2>
      {e.blockedForAnalysis && <div className="alert high">{e.blockReason}</div>}
      <p className="small"><strong>Instrumento:</strong> {e.instrument ? INSTRUMENT_LABEL[e.instrument] || e.instrument : "—"}</p>
      <p className="small"><strong>Código:</strong> {e.code || "—"}</p>
      <p className="small"><strong>Unidade:</strong> {e.unit || "não informada na planilha"}</p>
      <p className="small"><strong>Organização:</strong> {e.organization ? labelOf(e.organization) : "ausente"}</p>
      <p className="small"><strong>Fórmula / metodologia:</strong> {e.methodology || (e.formula != null ? String(e.formula) : "ausente na planilha")}</p>
      {e.leituraDeslocada && (
        <p className="small">Aba de leitura deslocada: {String(e.leituraDescricao)}</p>
      )}
      <p className="small"><strong>Resultados:</strong></p>
      <ul className="small">
        {results.length === 0 && !e.answer && <li>Sem série de resultado nesta base.</li>}
        {results.map((r) => (
          <li key={r.id}>
            {r.period}: {r.value !== undefined ? String(r.value) : `índice recente ${r.indiceRecente}`}
            {r.blockedForAnalysis ? " — bloqueado" : ""}
          </li>
        ))}
      </ul>
      {e.answer != null && e.answer !== "" && (
        <pre className="raw">{String(e.answer)}</pre>
      )}
      {(e.notes || []).map((n) => (
        <p className="small" key={n}>{n}</p>
      ))}
      <Link href={`/entidades/${encodeURIComponent(e.id)}`}>Ficha completa</Link>
    </div>
  );
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  const data = db();
  const left = a ? data.entityById.get(a) : undefined;
  const right = b ? data.entityById.get(b) : undefined;
  const rel = data.relations.find(
    (r) => (r.from === a && r.to === b) || (r.from === b && r.to === a),
  );
  return (
    <>
      <p className="small"><Link href="/gemeos">Gêmeos e candidatos</Link></p>
      <h1>Lado a lado</h1>
      {rel && (
        <div className="alert">
          <strong>{REL_LABEL[rel.type] || rel.type}</strong> · {rel.origin} · confiança {rel.confidence ?? "—"}
          <div className="small">{rel.justification}</div>
        </div>
      )}
      {!rel && (
        <div className="alert">Não há relação gravada entre estes dois ids. A comparação ainda pode ser lida nas fichas.</div>
      )}
      <div className="split">
        <Panel e={left} />
        <Panel e={right} />
      </div>
    </>
  );
}
