export type GraphNode = {
  id: string;
  name: string;
  type: string;
  code: string;
  instrument: string;
  instrumentLabel: string;
  organization: string;
  organizationLabel: string;
  theme: string;
  themeLabel: string;
  concept: string;
  conceptLabel: string;
  blocked: boolean;
  blockReason: string;
  unit: string;
  methodology: string;
};

export type GraphEdge = {
  id: string;
  from: string;
  to: string;
  type: string;
  origin: string;
  status: string;
  confidence: number | null;
  justification: string;
};

export type SearchHit = {
  id: string;
  name: string;
  type: string;
  code: string;
  instrument: string;
  instrumentLabel: string;
};

export type GraphSlice = {
  seed: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  neighborTotal: number;
  omittedNeighbors: number;
  omittedEdges: number;
};

export const START_POINTS = [
  { id: "ind:iso37120:05.01", label: "Desemprego · ISO 37120" },
  { id: "ind:iegm:i-saude:31.1", label: "SAMU · IEGM" },
  { id: "ind:ppa:87:0011", label: "SAMU · PPA" },
  { id: "ind:ppa:128:0010", label: "LED · PPA" },
  { id: "ind:iso37120:07.06", label: "Iluminação · ISO 37120" },
  { id: "ind:iso37120:23.01", label: "ISO 37120 23.01" },
  { id: "org:side", label: "SIDE" },
  { id: "conceito:desemprego-da-cidade", label: "Conceito desemprego" },
];
