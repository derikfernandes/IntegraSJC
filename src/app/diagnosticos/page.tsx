import { db, labelOf, ORIGIN_LABEL } from "@/lib/data";

function readableTitle(title: string): string {
  return title.replace(/\b(?:ind|perg|req|acao|org|conceito|tema|prog):[A-Za-z0-9:._-]+/g, (id) => {
    const name = labelOf(id);
    return name === id ? id : name;
  });
}

export default function DiagnosticsPage() {
  const { diagnostics, analyses } = db();
  const order = { alta: 0, media: 1, info: 2 } as Record<string, number>;
  const list = [...diagnostics].sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));
  const amb = analyses.find((a) => a.id === "an:23.01") as
    | { title: string; findings: string[]; ambiguity: string; decisionApplied: string }
    | undefined;
  return (
    <>
      <div className="page-head">
        <h1>Diagnósticos</h1>
        <p>Lacunas e contradições lidas nas planilhas. Inferência não é apresentada como fato.</p>
      </div>
      {amb ? (
        <div className="alert high">
          <strong>{amb.title}</strong>
          <p className="small">{amb.decisionApplied}</p>
          <ul className="small">
            {amb.findings.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <p className="small">{amb.ambiguity}</p>
        </div>
      ) : null}
      {list.map((d) => (
        <div className={`alert ${d.severity === "alta" ? "high" : ""}`} key={d.id}>
          <strong>{readableTitle(d.title)}</strong>
          <span className="badge">{d.severity}</span>
          <span className={`badge ${d.origin === "documentada" ? "doc" : "inf"}`}>{ORIGIN_LABEL[d.origin] || d.origin}</span>
          <div className="small">{d.detail}</div>
        </div>
      ))}
    </>
  );
}
