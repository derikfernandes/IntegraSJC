import { readFileSync } from "fs";
import path from "path";
import type {
  Diagnostic,
  Entity,
  Manifest,
  Relation,
  ResultRow,
  SourceRecord,
} from "./types";

const ROOT = process.cwd();

function load<T>(rel: string): T {
  return JSON.parse(readFileSync(path.join(ROOT, rel), "utf8")) as T;
}

let cache: ReturnType<typeof build> | null = null;

function build() {
  const manifest = load<Manifest>("data/knowledge/manifest.json");
  const instruments = load<{
    instruments: { id: string; name: string; kind: string; type: string; orgao: string }[];
    versions: { id: string; instrument: string; label: string; file: string }[];
  }>("data/knowledge/instruments.json");
  const entities = load<Entity[]>("data/knowledge/entities.json");
  const organizations = load<Entity[]>("data/knowledge/organizations.json");
  const themes = load<Entity[]>("data/knowledge/themes.json");
  const concepts = load<Entity[]>("data/knowledge/concepts.json");
  const relations = load<Relation[]>("data/knowledge/relations.json");
  const results = load<ResultRow[]>("data/knowledge/results.json");
  const diagnostics = load<Diagnostic[]>("data/knowledge/diagnostics.json");
  const analyses = load<Record<string, unknown>[]>("data/knowledge/analyses.json");
  const raw = load<{ records: SourceRecord[] }>("data/raw/source-records.json");
  const rawManifest = load<{ sheets: { file: string; sheet: string; rows: number }[] }>(
    "data/raw/manifest.json",
  );

  const entityById = new Map<string, Entity>();
  for (const e of [...entities, ...organizations, ...themes, ...concepts]) {
    entityById.set(e.id, e);
  }
  for (const i of instruments.instruments) {
    entityById.set(i.id, { id: i.id, type: "Instrumento", name: i.name });
  }
  const recordById = new Map(raw.records.map((r) => [r.id, r]));
  const resultsByIndicator = new Map<string, ResultRow[]>();
  for (const r of results) {
    const list = resultsByIndicator.get(r.indicator) || [];
    list.push(r);
    resultsByIndicator.set(r.indicator, list);
  }
  const relsByEntity = new Map<string, Relation[]>();
  for (const rel of relations) {
    for (const id of [rel.from, rel.to]) {
      const list = relsByEntity.get(id) || [];
      list.push(rel);
      relsByEntity.set(id, list);
    }
  }

  return {
    manifest,
    instruments,
    entities,
    organizations,
    themes,
    concepts,
    relations,
    results,
    diagnostics,
    analyses,
    records: raw.records,
    sheets: rawManifest.sheets,
    entityById,
    recordById,
    resultsByIndicator,
    relsByEntity,
  };
}

export function db() {
  if (!cache) cache = build();
  return cache;
}

export function labelOf(id: string): string {
  const e = db().entityById.get(id);
  if (!e) return id;
  return e.name || e.sigla || id;
}

export const INSTRUMENT_LABEL: Record<string, string> = {
  "inst:iegm": "IEGM",
  "inst:ppa": "PPA 2026–2029",
  "inst:iso37120": "ISO 37120",
  "inst:iso37122": "ISO 37122",
  "inst:iso37123": "ISO 37123",
  "inst:iso37125": "ISO 37125",
  "inst:pe-seqv": "PE SEQV",
};

export const TYPE_LABEL: Record<string, string> = {
  Indicador: "Indicador",
  Pergunta: "Pergunta de avaliação",
  Requisito: "Requisito",
  Comentario: "Comentário",
  Programa: "Programa",
  Acao: "Ação",
  Receita: "Receita",
  Estrategia: "Estratégia",
  Perspectiva: "Perspectiva",
  Organizacao: "Organização",
  Tema: "Tema",
  Conceito: "Conceito",
  Instrumento: "Instrumento",
};

export const REL_LABEL: Record<string, string> = {
  equivalencia: "Equivalência",
  equivalencia_parcial: "Equivalência parcial",
  decomposicao: "Decomposição",
  dependencia: "Dependência",
  contribuicao: "Contribuição",
  relacao_tematica: "Relação temática",
  hierarquia: "Hierarquia",
  responsabilidade: "Responsabilidade",
  mensuracao: "Mensuração",
  vinculacao: "Vinculação",
  dependencia_pergunta: "Dependência de pergunta",
  mesmo_codigo_programas_distintos: "Mesmo código em programas distintos",
  contradicao_descricao: "Contradição de descrição",
  candidato_gemeo: "Candidato a gêmeo",
  evidencia_insuficiente: "Evidência insuficiente",
};
