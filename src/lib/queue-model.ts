export type EvidenceView = {
  id: string;
  file: string;
  sheet: string;
  row: number;
  excerpt: string;
};

export type QueueSide = {
  id: string;
  name: string;
  type: string;
  instrument: string;
  code: string;
};

export type QueueItem = {
  id: string;
  from: QueueSide;
  to: QueueSide;
  type: string;
  origin: string;
  status: string;
  justification: string;
  confidence: number | null;
  similarity: number | null;
  evidence: EvidenceView[];
};
