import { GraphWorkspace } from "@/components/GraphWorkspace";
import { IntelTabs } from "@/components/IntelTabs";
import { MetricCards } from "@/components/MetricCards";
import { db } from "@/lib/data";
import { buildGraphSlice, DEFAULT_SEED, searchIndex } from "@/lib/graph";
import { intelligenceMetrics } from "@/lib/metrics";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  const seed = id || DEFAULT_SEED;
  const slice = buildGraphSlice(seed) || buildGraphSlice(DEFAULT_SEED);
  const seedEntity = db().entityById.get(slice?.seed || DEFAULT_SEED);

  return (
    <>
      <div className="page-head">
        <h1>Integra Intelligence</h1>
        <p>
          Grafo contextual. Linha contínua é relação documentada; tracejada é inferida e segue pendente.
          Equivalência não foi confirmada nesta entrega.
        </p>
      </div>
      <MetricCards items={intelligenceMetrics()} />
      <IntelTabs />
      {seedEntity?.blockedForAnalysis ? (
        <div className="alert high">
          O nó central está bloqueado para análise. O grafo mostra o contexto, sem usar o resultado como evidência.
        </div>
      ) : null}
      {id && !buildGraphSlice(id) ? (
        <div className="alert">A entidade pedida não está na base. O grafo abriu no recorte inicial de desemprego.</div>
      ) : null}
      {slice ? <GraphWorkspace slice={slice} index={searchIndex()} /> : null}
    </>
  );
}
