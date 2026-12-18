import Link from "next/link";
import { db, entityCode, instrumentLabel, labelOf, ORIGIN_LABEL, REL_LABEL } from "@/lib/data";

const FEATURED = [
  ["ind:iso37120:05.01", "ind:iso37125:07.01", "Desemprego — ISO 37120 e 37125"],
  ["ind:iegm:i-saude:31.1", "ind:ppa:87:0011", "SAMU — IEGM e PPA"],
  ["ind:ppa:128:0010", "ind:iso37120:07.06", "LED no PPA e consumo ISO"],
  ["ind:iso37120:23.01", "ind:iso37120:22.04", "ISO 37120 23.01 — contradição"],
];

function sideLine(id: string): string {
  const e = db().entityById.get(id);
  if (!e) return id;
  const inst = e.instrument ? instrumentLabel(e.instrument) : "";
  const code = entityCode(e.code);
  return [inst, code, labelOf(id)].filter(Boolean).join(" · ");
}

export default function TwinsPage() {
  const { relations } = db();
  const twins = relations.filter((r) =>
    ["candidato_gemeo", "evidencia_insuficiente", "equivalencia_parcial"].includes(r.type),
  );
  return (
    <>
      <div className="page-head">
        <h1>Gêmeos e candidatos</h1>
        <p>
          Título igual não confirma equivalência. A ISO 37125 não traz metodologia nem resultado.
          Resultados bloqueados não entram como evidência de igualdade.
        </p>
      </div>
      <h2>Casos iniciais</h2>
      <div className="grid cards">
        {FEATURED.map(([a, b, title]) => (
          <Link key={title} href={`/gemeos/comparar?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`} className="card">
            <strong>{title}</strong>
            <div className="small">{sideLine(a)}</div>
            <div className="small">{sideLine(b)}</div>
          </Link>
        ))}
      </div>
      <h2>Candidatos ({twins.length})</h2>
      <p className="small muted">
        Inclui os 52 pares ISO de título igual e as equivalências parciais de SAMU e LED.
        A visão geral conta só os 52 pares ISO.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Tipo</th><th>Esquerda</th><th>Direita</th><th>Origem</th><th></th></tr>
          </thead>
          <tbody>
            {twins.map((r) => (
              <tr key={r.id}>
                <td>{REL_LABEL[r.type] || r.type}</td>
                <td>
                  <Link className="name-cell" href={`/entidades/${encodeURIComponent(r.from)}`}>{labelOf(r.from)}</Link>
                  <div className="small muted">{sideLine(r.from)}</div>
                </td>
                <td>
                  <Link className="name-cell" href={`/entidades/${encodeURIComponent(r.to)}`}>{labelOf(r.to)}</Link>
                  <div className="small muted">{sideLine(r.to)}</div>
                </td>
                <td><span className={`badge ${r.origin === "documentada" ? "doc" : "inf"}`}>{ORIGIN_LABEL[r.origin] || r.origin}</span></td>
                <td>
                  <Link href={`/gemeos/comparar?a=${encodeURIComponent(r.from)}&b=${encodeURIComponent(r.to)}`}>Comparar</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
