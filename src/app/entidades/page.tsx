import { EntityCatalog } from "@/components/EntityCatalog";
import { db, displayName, entityCode, labelOf } from "@/lib/data";

export default async function EntitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tipo?: string; instrumento?: string }>;
}) {
  const params = await searchParams;
  const { entities, organizations, themes, concepts } = db();
  const rows = [...entities, ...organizations, ...themes, ...concepts].map((e) => ({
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
  const instruments = [...new Set(rows.map((r) => r.instrument).filter(Boolean) as string[])].sort();
  const orgs = organizations
    .map((o) => ({ id: o.id, name: displayName(o) }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  return (
    <>
      <div className="page-head">
        <h1>Catálogo de entidades</h1>
        <p>
          Nomes vêm da leitura normalizada ou, quando a planilha não traz nome, do código
          já registrado. A ficha mantém o registro original ao lado dessa leitura.
        </p>
      </div>
      <EntityCatalog
        rows={rows}
        types={types}
        instruments={instruments}
        organizations={orgs}
        initialQuery={params.q || ""}
        initialType={params.tipo || ""}
        initialInstrument={params.instrumento || ""}
      />
    </>
  );
}
