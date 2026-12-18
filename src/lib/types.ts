export type Origin = "documentada" | "inferida";

export type SourceRecord = {
  id: string;
  file: string;
  sheet: string;
  row: number;
  instrument: string;
  raw: Record<string, unknown>;
  formulas?: Record<string, string>;
  isoCode?: string;
  isoCodeRule?: string;
  note?: string;
};

export type Entity = {
  id: string;
  type: string;
  name?: string;
  instrument?: string;
  code?: string | number;
  theme?: string | null;
  subtheme?: string | null;
  concept?: string;
  organization?: string | null;
  sourceRecords?: string[];
  blockedForAnalysis?: boolean;
  blockReason?: string | null;
  notes?: string[];
  methodology?: string | null;
  methodologyNote?: string;
  unit?: string | null;
  program?: string;
  group?: string;
  answer?: unknown;
  formula?: unknown;
  kind?: string;
  leituraDescricao?: unknown;
  leituraDeslocada?: boolean;
  nameFromResultSheet?: string;
  adoptedName?: string | null;
  adoptedNameSource?: string;
  segment?: string | null;
  status2024?: unknown;
  evolution?: string | null;
  classificationOrigin?: Origin;
  responsibleUnit?: string | null;
  peopleOmitted?: boolean;
  actionPlan?: unknown;
  meta?: unknown;
  controlType?: unknown;
  perspective?: string;
  strategy?: string;
  indicatorId?: string;
  nameOrigin?: string;
  metasFisicas?: unknown[];
  custos?: unknown[];
  sigla?: string;
  natureza?: string;
  tipo?: string;
  deducao?: unknown;
  valores?: unknown[];
  aliases?: string[];
  definition?: string;
  score?: unknown;
  parentQuestion?: string | null;
  itemResposta?: unknown;
  dataType?: string;
};

export type Relation = {
  id: string;
  from: string;
  to: string;
  type: string;
  origin: Origin;
  status: string;
  confidence: number | null;
  similarity: number | null;
  evidence: string[];
  justification: string;
};

export type Diagnostic = {
  id: string;
  severity: string;
  title: string;
  detail: string;
  evidence: string[];
  origin: Origin;
  ambiguity?: boolean;
};

export type ResultRow = {
  id: string;
  indicator: string;
  period: string;
  value?: unknown;
  indiceRecente?: unknown;
  indiceFuturo?: unknown;
  metas?: unknown[];
  blockedForAnalysis?: boolean;
  sourceRecord: string;
};

export type Manifest = {
  ontologyVersion: string;
  generatedAt: string;
  sources: string[];
  counts: Record<string, number>;
  qualityRules: string[];
};
