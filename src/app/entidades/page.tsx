import { EntityCatalog } from "@/components/EntityCatalog";
import { db } from "@/lib/data";

export default function EntitiesPage() {
  const { entities, organizations } = db();
  const rows = [...entities, ...organizations].map((e) => ({
    id: e.id,
    type: e.type,
    name: e.name || e.sigla,
    instrument: e.instrument,
    code: e.code,
    theme: e.theme,
    organization: e.organization,
    blockedForAnalysis: e.blockedForAnalysis,
  }));
  const types = [...new Set(rows.map((r) => r.type))].sort();
  const instruments = [...new Set(rows.map((r) => r.instrument).filter(Boolean) as string[])].sort();
  return (
    <>
      <h1>Catálogo de entidades</h1>
      <p className="lead">
        A ficha mostra o registro original ao lado da leitura normalizada. Conceitos
        e temas não apagam o texto da planilha.
      </p>
      <EntityCatalog rows={rows} types={types} instruments={instruments} />
    </>
  );
}
