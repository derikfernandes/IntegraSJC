import Link from "next/link";
import { db, entityCode, instrumentLabel, labelOf, ORIGIN_LABEL, REL_LABEL, TYPE_LABEL } from "@/lib/data";
import type { Entity } from "@/lib/types";

function resultText(id: string): string {
  const results = db().resultsByIndicator.get(id) || [];
  if (results.length === 0) return "Sem série de resultado nesta base.";
  return results
    .map((r) => `${r.period}: ${r.value !== undefined ? String(r.value) : `índice recente ${r.indiceRecente}`}${r.blockedForAnalysis ? " — bloqueado" : ""}`)
    .join(" · ");
}

function field(e: Entity | undefined, key: string): string {
  if (!e) return "Entidade não encontrada.";
  switch (key) {
    case "nome":
      return labelOf(e.id);
    case "tipo":
      return TYPE_LABEL[e.type] || e.type;
    case "instrumento":
      return e.instrument ? instrumentLabel(e.instrument) : "não informado";
    case "codigo":
      return entityCode(e.code) || "não informado";
    case "unidade":
      return e.unit || "não informada na planilha";
    case "organizacao":
      return e.organization ? labelOf(e.organization) : "ausente";
    case "tema":
      return e.theme ? labelOf(e.theme) : "—";
    case "metodologia":
      return e.methodology || (e.formula != null ? String(e.formula) : "ausente na planilha");
    case "resultados":
      return e.answer != null && e.answer !== "" ? String(e.answer) : resultText(e.id);
    case "bloqueio":
      return e.blockedForAnalysis ? e.blockReason || "bloqueado" : "não bloqueado";
    default:
      return "—";
  }
}

const ROWS = [
  ["nome", "Nome"],
  ["tipo", "Tipo"],
  ["instrumento", "Instrumento"],
  ["codigo", "Código"],
  ["unidade", "Unidade"],
  ["organizacao", "Organização"],
  ["tema", "Tema"],
  ["metodologia", "Fórmula / metodologia"],
  ["resultados", "Resultados ou resposta"],
  ["bloqueio", "Bloqueio"],
] as const;

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  const data = db();
  const left = a ? data.entityById.get(a) : undefined;
  const right = b ? data.entityById.get(b) : undefined;
  const rel = data.relations.find((r) => (r.from === a && r.to === b) || (r.from === b && r.to === a));

  return (
    <>
      <div className="crumb"><Link href="/gemeos">Gêmeos e candidatos</Link></div>
      <div className="page-head">
        <h1>Comparação lado a lado</h1>
        <p>Os dois lados aparecem pelo nome. Diferença de campo fica destacada. Título igual não fecha equivalência.</p>
      </div>
      {rel ? (
        <div className="alert">
          <strong>{REL_LABEL[rel.type] || rel.type}</strong>
          <div className="small">
            <span className={`badge ${rel.origin === "documentada" ? "doc" : "inf"}`}>{ORIGIN_LABEL[rel.origin] || rel.origin}</span>
            confiança {rel.confidence ?? "—"}
          </div>
          <div className="small">{rel.justification}</div>
        </div>
      ) : (
        <div className="alert">Não há relação gravada entre estes dois registros. A comparação ainda pode ser lida nos campos.</div>
      )}
      <div className="table-wrap compare-table">
        <table>
          <thead>
            <tr>
              <th>Campo</th>
              <th>{left ? `${left.instrument ? instrumentLabel(left.instrument) : ""}${entityCode(left.code) ? ` · ${entityCode(left.code)}` : ""} · ${labelOf(left.id)}` : "Lado A"}</th>
              <th>{right ? `${right.instrument ? instrumentLabel(right.instrument) : ""}${entityCode(right.code) ? ` · ${entityCode(right.code)}` : ""} · ${labelOf(right.id)}` : "Lado B"}</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([key, label]) => {
              const lv = field(left, key);
              const rv = field(right, key);
              const diff = lv !== rv;
              return (
                <tr key={key}>
                  <th>{label}</th>
                  <td className={diff ? "diff small" : "small"}>{lv}</td>
                  <td className={diff ? "diff small" : "small"}>{rv}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="actions">
        {left ? <Link className="btn" href={`/entidades/${encodeURIComponent(left.id)}`}>Ficha {left.instrument ? instrumentLabel(left.instrument) : ""} {entityCode(left.code)}</Link> : null}
        {right ? <Link className="btn" href={`/entidades/${encodeURIComponent(right.id)}`}>Ficha {right.instrument ? instrumentLabel(right.instrument) : ""} {entityCode(right.code)}</Link> : null}
        {left ? <Link className="btn" href={`/?id=${encodeURIComponent(left.id)}`}>Ver no grafo</Link> : null}
      </p>
    </>
  );
}
