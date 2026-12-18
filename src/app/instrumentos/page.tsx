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
      <h1>Catálogo de instrumentos</h1>
      <p className="lead">
        Cada instrumento foi lido aba por aba. O que não foi entregue aparece como
        ausência, sem planejamento de base nova nesta fase.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Instrumento</th>
              <th>Tipo</th>
              <th>Órgão</th>
              <th>Entidades</th>
            </tr>
          </thead>
          <tbody>
            {instruments.instruments.map((i) => (
              <tr key={i.id}>
                <td>
                  <Link href={`/instrumentos/${encodeURIComponent(i.id)}`}>{i.name}</Link>
                  <div className="small muted">{i.id}</div>
                </td>
                <td>{i.kind}</td>
                <td>{i.orgao}</td>
                <td>{entities.filter((e) => e.instrument === i.id).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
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
