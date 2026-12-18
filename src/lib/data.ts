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
import { conceptDisplay, themeDisplay } from "./labels";

export {
  INSTRUMENT_LABEL,
  ORIGIN_LABEL,
  REL_COLOR,
  REL_LABEL,
  STATUS_LABEL,
  THEME_DISPLAY,
  TYPE_COLOR,
  TYPE_LABEL,
  conceptDisplay,
  instrumentLabel,
  themeDisplay,
} from "./labels";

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
  return displayName(e);
}

export function displayName(e: {
  id: string;
  type: string;
  name?: string;
  sigla?: string;
  code?: string | number;
  tipo?: string;
}): string {
  if (e.type === "Tema") return themeDisplay(e.id, e.name);
  if (e.type === "Conceito") return conceptDisplay(e.name) || e.id;
  if (e.type === "Organizacao") {
    if (e.sigla && e.name && e.sigla !== e.name) return `${e.sigla} · ${e.name}`;
    return e.name || e.sigla || e.id;
  }
  if (e.name) return e.name;
  if (e.type === "Receita" && e.code != null) {
    return e.tipo ? `Receita ${e.code} · ${e.tipo}` : `Receita ${e.code}`;
  }
  if (e.code != null && e.code !== "") return String(e.code);
  return e.id;
}

export function entityCode(code?: string | number | null): string {
  if (code === null || code === undefined || code === "") return "";
  return String(code);
}
