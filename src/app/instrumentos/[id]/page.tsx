import Link from "next/link";
import { notFound } from "next/navigation";
import { db, TYPE_LABEL } from "@/lib/data";

export default async function InstrumentDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: raw } = await params;
  const id = decodeURIComponent(raw);
  const { instruments, entities } = db();
  const inst = instruments.instruments.find((i) => i.id === id);
  if (!inst) notFound();
  const versions = instruments.versions.filter(
    (v) => v.instrument === id || (id.startsWith("inst:iso") && v.id === "ver:iso:pit-2026"),
  );
  const list = entities.filter((e) => e.instrument === id);
  return (
    <>
      <p className="small"><Link href="/instrumentos">Instrumentos</Link></p>
      <h1>{inst.name}</h1>
      <p className="lead">{inst.kind} · {inst.orgao} · {inst.id}</p>
      <div className="card">
        {versions.map((v) => (
          <div key={v.id} className="small">
            Versão: {v.label} · arquivo {v.file}
          </div>
        ))}
      </div>
      <h2>Entidades ({list.length})</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Tipo</th><th>Código</th><th>Nome</th></tr>
          </thead>
          <tbody>
            {list.slice(0, 400).map((e) => (
              <tr key={e.id}>
                <td>{TYPE_LABEL[e.type] || e.type}</td>
                <td className="small">{e.code || "—"}</td>
                <td>
                  <Link href={`/entidades/${encodeURIComponent(e.id)}`}>{e.name || e.id}</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length > 400 && <p className="muted small">Mostrando 400 de {list.length}. Use o catálogo de entidades para filtrar.</p>}
    </>
  );
}
