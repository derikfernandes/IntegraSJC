import { db } from "@/lib/data";

export default function DiagnosticsPage() {
  const { diagnostics, analyses } = db();
  const order = { alta: 0, media: 1, info: 2 } as Record<string, number>;
  const list = [...diagnostics].sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));
  const amb = analyses.find((a) => a.id === "an:23.01") as
    | { title: string; findings: string[]; ambiguity: string; decisionApplied: string }
    | undefined;
  return (
    <>
      <h1>Diagnósticos</h1>
      <p className="lead">
        Lacunas e contradições lidas nas planilhas. Inferência não é apresentada
        como fato.
      </p>
      {amb && (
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
      )}
      {list.map((d) => (
        <div className={`alert ${d.severity === "alta" ? "high" : ""}`} key={d.id}>
          <strong>{d.title}</strong>{" "}
          <span className="badge">{d.severity}</span>
          <span className={`badge ${d.origin === "documentada" ? "doc" : "inf"}`}>{d.origin}</span>
          <div className="small">{d.detail}</div>
        </div>
      ))}
    </>
  );
}
