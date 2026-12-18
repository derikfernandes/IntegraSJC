import { db, displayName, entityCode, instrumentLabel, labelOf } from "./data";
import type { GraphEdge, GraphNode, GraphSlice, SearchHit } from "./graph-model";
import type { Entity, Relation } from "./types";

export type { GraphEdge, GraphNode, GraphSlice, SearchHit };
export { START_POINTS } from "./graph-model";

export const DEFAULT_SEED = "ind:iso37120:05.01";
export const MAX_NEIGHBORS = 40;
export const MAX_EDGES = 90;

const PRIORITY = [
  "contradicao_descricao",
  "evidencia_insuficiente",
  "candidato_gemeo",
  "equivalencia_parcial",
  "equivalencia",
  "contribuicao",
  "mesmo_codigo_programas_distintos",
  "dependencia",
  "decomposicao",
  "vinculacao",
  "hierarquia",
  "dependencia_pergunta",
  "relacao_tematica",
  "mensuracao",
  "responsabilidade",
];

function priorityOf(type: string): number {
  const index = PRIORITY.indexOf(type);
  return index === -1 ? PRIORITY.length : index;
}

function nodeOf(entity: Entity | undefined, id: string): GraphNode {
  if (!entity) {
    return {
      id,
      name: id,
      type: "?",
      code: "",
      instrument: "",
      instrumentLabel: "",
      organization: "",
      organizationLabel: "",
      theme: "",
      themeLabel: "",
      concept: "",
      conceptLabel: "",
      blocked: false,
      blockReason: "",
      unit: "",
      methodology: "",
    };
  }
  const methodology = entity.methodology || (entity.formula != null ? String(entity.formula) : "");
  return {
    id: entity.id,
    name: displayName(entity),
    type: entity.type,
    code: entityCode(entity.code),
    instrument: entity.instrument || "",
    instrumentLabel: entity.instrument ? instrumentLabel(entity.instrument) : "",
    organization: entity.organization || "",
    organizationLabel: entity.organization ? labelOf(entity.organization) : "",
    theme: entity.theme || "",
    themeLabel: entity.theme ? labelOf(entity.theme) : "",
    concept: entity.concept || "",
    conceptLabel: entity.concept ? labelOf(entity.concept) : "",
    blocked: Boolean(entity.blockedForAnalysis),
    blockReason: entity.blockReason || "",
    unit: entity.unit || "",
    methodology: methodology.slice(0, 320),
  };
}

export function buildGraphSlice(seed: string): GraphSlice | null {
  const data = db();
  if (!data.entityById.has(seed)) return null;

  const incident = [...(data.relsByEntity.get(seed) || [])].sort((a, b) => {
    const byPriority = priorityOf(a.type) - priorityOf(b.type);
    if (byPriority !== 0) return byPriority;
    const otherA = a.from === seed ? a.to : a.from;
    const otherB = b.from === seed ? b.to : b.from;
    return labelOf(otherA).localeCompare(labelOf(otherB), "pt-BR");
  });

  const neighborIds: string[] = [];
  const seen = new Set<string>([seed]);
  for (const rel of incident) {
    const other = rel.from === seed ? rel.to : rel.from;
    if (seen.has(other)) continue;
    seen.add(other);
    neighborIds.push(other);
  }

  const keptNeighbors = neighborIds.slice(0, MAX_NEIGHBORS);
  const nodeIds = new Set<string>([seed, ...keptNeighbors]);
  const among = data.relations.filter((rel) => nodeIds.has(rel.from) && nodeIds.has(rel.to));
  const ranked = [...among].sort((a, b) => priorityOf(a.type) - priorityOf(b.type));
  const keptEdges = ranked.slice(0, MAX_EDGES);

  return {
    seed,
    nodes: [...nodeIds].map((id) => nodeOf(data.entityById.get(id), id)),
    edges: keptEdges.map(edgeOf),
    neighborTotal: neighborIds.length,
    omittedNeighbors: Math.max(0, neighborIds.length - keptNeighbors.length),
    omittedEdges: Math.max(0, ranked.length - keptEdges.length),
  };
}

function edgeOf(rel: Relation): GraphEdge {
  return {
    id: rel.id,
    from: rel.from,
    to: rel.to,
    type: rel.type,
    origin: rel.origin,
    status: rel.status,
    confidence: rel.confidence,
    justification: rel.justification,
  };
}

export function searchIndex(): SearchHit[] {
  return [...db().entityById.values()]
    .map((entity) => ({
      id: entity.id,
      name: displayName(entity),
      type: entity.type,
      code: entityCode(entity.code),
      instrument: entity.instrument || "",
      instrumentLabel: entity.instrument ? instrumentLabel(entity.instrument) : "",
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
