import { db, displayName, entityCode, instrumentLabel, labelOf } from "./data";
import type { EvidenceView, QueueItem, QueueSide } from "./queue-model";
import type { Relation, SourceRecord } from "./types";

export type { EvidenceView, QueueItem, QueueSide };

export const QUEUE_TYPES = new Set([
  "candidato_gemeo",
  "evidencia_insuficiente",
  "equivalencia_parcial",
  "contribuicao",
  "contradicao_descricao",
]);

const EXCERPT_KEYS = [
  "Descrição",
  "Texto da Pergunta",
  "Indicador",
  "Descricao",
  "Descrição do Indicador",
  "Estratégia",
  "Estrategia",
  "Programa",
  "Nome",
];

function excerptOf(record: SourceRecord): string {
  for (const key of EXCERPT_KEYS) {
    const value = record.raw[key];
    if (typeof value === "string" && value.trim()) return clipExcerpt(value.trim());
  }
  for (const value of Object.values(record.raw)) {
    if (typeof value === "string" && value.trim().length > 16) return clipExcerpt(value.trim());
  }
  return "";
}

function clipExcerpt(text: string): string {
  if (text.length <= 220) return text;
  const cut = text.slice(0, 220);
  const at = cut.lastIndexOf(" ");
  return `${(at > 140 ? cut.slice(0, at) : cut).trim()}…`;
}

function sideOf(id: string): QueueSide {
  const entity = db().entityById.get(id);
  return {
    id,
    name: entity ? displayName(entity) : id,
    type: entity?.type || "",
    instrument: entity?.instrument ? instrumentLabel(entity.instrument) : "",
    code: entityCode(entity?.code),
  };
}

export function evidenceViews(ids: string[]): EvidenceView[] {
  const data = db();
  return ids.map((id) => {
    const record = data.recordById.get(id);
    if (!record) {
      return { id, file: "", sheet: "", row: 0, excerpt: "" };
    }
    return {
      id,
      file: record.file,
      sheet: record.sheet,
      row: record.row,
      excerpt: excerptOf(record),
    };
  });
}

export function isQueueRelation(rel: Relation): boolean {
  if (QUEUE_TYPES.has(rel.type)) return true;
  return (
    rel.origin === "inferida" &&
    rel.type === "relacao_tematica" &&
    rel.from.startsWith("ind:") &&
    rel.to.startsWith("ind:")
  );
}

export function validationQueue(): QueueItem[] {
  return db()
    .relations.filter(isQueueRelation)
    .map((rel) => ({
      id: rel.id,
      from: sideOf(rel.from),
      to: sideOf(rel.to),
      type: rel.type,
      origin: rel.origin,
      status: rel.status,
      justification: rel.justification,
      confidence: rel.confidence,
      similarity: rel.similarity,
      evidence: evidenceViews(rel.evidence || []),
    }));
}

export function pendingQueueCount(): number {
  return validationQueue().length;
}

export function queueIds(): string[] {
  return validationQueue().map((item) => item.id);
}

export function queueLabel(id: string): string {
  return labelOf(id);
}
