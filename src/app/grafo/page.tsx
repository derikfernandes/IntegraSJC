import { GraphView } from "@/components/GraphView";
import { db, instrumentLabel, labelOf } from "@/lib/data";

const DEFAULT = "ind:iso37120:05.01";
const HIDDEN = new Set(["responsabilidade", "mensuracao", "relacao_tematica"]);

export default async function GraphPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  const seed = id || DEFAULT;
  const data = db();
  const rels = (data.relsByEntity.get(seed) || []).filter((r) => !HIDDEN.has(r.type) || r.origin === "inferida");
  const useful = rels.filter((r) => !["responsabilidade", "mensuracao"].includes(r.type)).slice(0, 36);
  const nodeIds = new Set<string>([seed]);
  for (const r of useful) {
    nodeIds.add(r.from);
    nodeIds.add(r.to);
  }
  const nodes = [...nodeIds].map((nid) => {
    const ent = data.entityById.get(nid);
    const inst = ent?.instrument ? instrumentLabel(ent.instrument) : "";
    const code = ent?.code ? `${ent.code} · ` : "";
    return {
      id: nid,
      label: `${inst ? inst + " · " : ""}${code}${labelOf(nid)}`,
      type: ent?.type || "?",
      blocked: Boolean(ent?.blockedForAnalysis),
    };
  });
  const seedBlocked = Boolean(data.entityById.get(seed)?.blockedForAnalysis);
  const seeds = [
    { id: "ind:iso37120:05.01", label: "ISO 37120 05.01 — desemprego" },
    { id: "ind:iso37125:07.01", label: "ISO 37125 07.01 — desemprego" },
    { id: "ind:iegm:i-saude:31.1", label: "IEGM — tempo SAMU" },
    { id: "ind:ppa:87:0011", label: "PPA 87 — SAMU" },
    { id: "ind:ppa:128:0010", label: "PPA 128 — LED" },
    { id: "ind:iso37120:07.06", label: "ISO 37120 07.06 — iluminação" },
    { id: "ind:iso37120:23.01", label: "ISO 37120 23.01 — ambíguo" },
    { id: "conceito:desemprego-da-cidade", label: "Conceito desemprego da cidade" },
    { id: "org:side", label: "SIDE" },
    { id: "org:seqv", label: "SEQV" },
  ];
  return (
    <>
      <h1>Grafo contextualizado</h1>
      <p className="lead">
        Vínculos formais e candidatos ao redor de um nó. Relação inferida aparece
        tracejada. O grafo consolidado da operação futura só deve absorver o que
        for validado; aqui os candidatos ainda estão visíveis para análise.
      </p>
      {seedBlocked && (
        <div className="alert high">O nó central está bloqueado para análise. O grafo mostra o contexto, sem usar o resultado como evidência.</div>
      )}
      <GraphView seed={seed} nodes={nodes} edges={useful} seeds={seeds} />
    </>
  );
}
