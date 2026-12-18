import Link from "next/link";
import { db } from "@/lib/data";

export default function InstrumentsPage() {
  const { instruments, sheets, entities } = db();
  const missing = [
    "ODS",
    "PDDI (há só menções)",
    "Plano de Gestão",
    "Planos Municipais",
    "POP",
    "Planejamento estratégico das demais secretarias",
  ];
  return (
    <>
      <div className="page-head">
        <h1>Catálogo de instrumentos</h1>
        <p>Cada instrumento foi lido aba por aba. O que não foi entregue aparece como ausência.</p>
      </div>
      <div className="grid cards">
        {instruments.instruments.map((inst) => {
          const count = entities.filter((e) => e.instrument === inst.id).length;
          const versions = instruments.versions.filter(
            (v) => v.instrument === inst.id || (inst.id.startsWith("inst:iso") && v.id === "ver:iso:pit-2026"),
          );
          return (
            <Link key={inst.id} href={`/instrumentos/${encodeURIComponent(inst.id)}`} className="card">
              <div className="small muted">{inst.kind} · {inst.orgao}</div>
              <strong>{inst.name}</strong>
              <div className="small">{count} entidades com este instrumento</div>
              <div className="small muted">{versions.map((v) => v.label).join(" · ") || "versão não associada neste catálogo"}</div>
            </Link>
          );
        })}
      </div>

      <h2>Abas carregadas</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Arquivo</th><th>Aba</th><th>Linhas</th></tr>
          </thead>
          <tbody>
            {sheets.map((s) => (
              <tr key={s.file + s.sheet}>
                <td className="small">{s.file}</td>
                <td>{s.sheet}</td>
                <td>{s.rows}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Não carregado</h2>
      <ul>
        {missing.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
    </>
  );
}
