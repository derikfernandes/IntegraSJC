import Link from "next/link";
import { notFound } from "next/navigation";
import { EntityCatalog } from "@/components/EntityCatalog";
import { db, displayName, entityCode, labelOf } from "@/lib/data";

export default async function InstrumentDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: raw } = await params;
  const id = decodeURIComponent(raw);
  const { instruments, entities, organizations } = db();
  const inst = instruments.instruments.find((i) => i.id === id);
  if (!inst) notFound();
  const versions = instruments.versions.filter(
    (v) => v.instrument === id || (id.startsWith("inst:iso") && v.id === "ver:iso:pit-2026"),
  );
  const list = entities.filter((e) => e.instrument === id);
  const rows = list.map((e) => ({
    id: e.id,
    type: e.type,
    name: displayName(e),
    instrument: e.instrument,
    code: entityCode(e.code),
    theme: e.theme ? labelOf(e.theme) : "",
    organizationId: e.organization || "",
    organization: e.organization ? labelOf(e.organization) : "",
    blockedForAnalysis: e.blockedForAnalysis,
  }));
  const types = [...new Set(rows.map((r) => r.type))].sort();
  const orgs = organizations.map((o) => ({ id: o.id, name: displayName(o) }));

  return (
    <>
      <div className="crumb"><Link href="/instrumentos">Instrumentos</Link></div>
      <div className="page-head">
        <h1>{inst.name}</h1>
        <p>{inst.kind} · {inst.orgao} · {list.length} entidades</p>
      </div>
      <div className="card" style={{ marginBottom: 12 }}>
        {versions.map((v) => (
          <div key={v.id} className="small">Versão: {v.label} · arquivo {v.file}</div>
        ))}
      </div>
      <EntityCatalog
        rows={rows}
        types={types}
        instruments={[id]}
        organizations={orgs}
        initialInstrument={id}
      />
    </>
  );
}
