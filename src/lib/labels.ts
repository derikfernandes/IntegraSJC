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

/** Rótulos de exibição alinhados aos segmentos ISO e grupos IEGM já lidos nas planilhas. */
export const THEME_DISPLAY: Record<string, string> = {
  "tema:mobilidade": "Mobilidade",
  "tema:economia": "Economia",
  "tema:energia": "Energia",
  "tema:meio-ambiente": "Meio ambiente",
  "tema:habitacao": "Habitação",
  "tema:condicoes-sociais": "Condições sociais",
  "tema:planejamento-urbano": "Planejamento urbano",
  "tema:financas": "Finanças",
  "tema:seguranca": "Segurança",
  "tema:governanca": "Governança",
  "tema:educacao": "Educação",
  "tema:saude": "Saúde",
  "tema:saneamento": "Saneamento",
  "tema:alimentacao": "Alimentação",
  "tema:esporte-cultura": "Esporte e cultura",
  "tema:tecnologia": "Tecnologia",
  "tema:planejamento": "Planejamento",
  "tema:cidade": "Cidade",
  "tema:previdencia": "Previdência",
  "tema:gestao": "Gestão",
};

export const STATUS_LABEL: Record<string, string> = {
  pendente: "Pendente",
  aceita: "Aceita",
  rejeitada: "Rejeitada",
  corrigida: "Corrigida",
  reclassificada: "Corrigida",
  documentada: "Documentada",
};

export const ORIGIN_LABEL: Record<string, string> = {
  documentada: "Documentada",
  inferida: "Inferida",
};

export const TYPE_COLOR: Record<string, string> = {
  Indicador: "#2563eb",
  Pergunta: "#0f766e",
  Requisito: "#7c3aed",
  Comentario: "#64748b",
  Programa: "#c2410c",
  Acao: "#ea580c",
  Receita: "#a16207",
  Estrategia: "#be185d",
  Perspectiva: "#9d174d",
  Organizacao: "#047857",
  Tema: "#0369a1",
  Conceito: "#b45309",
  Instrumento: "#1e3a8a",
};

export const REL_COLOR: Record<string, string> = {
  equivalencia: "#1d4ed8",
  equivalencia_parcial: "#2563eb",
  decomposicao: "#7c3aed",
  dependencia: "#0f766e",
  contribuicao: "#c2410c",
  relacao_tematica: "#0284c7",
  hierarquia: "#4338ca",
  responsabilidade: "#047857",
  mensuracao: "#b45309",
  vinculacao: "#334155",
  dependencia_pergunta: "#0e7490",
  mesmo_codigo_programas_distintos: "#a16207",
  contradicao_descricao: "#b91c1c",
  candidato_gemeo: "#1d4ed8",
  evidencia_insuficiente: "#b45309",
};

export function instrumentLabel(id?: string | null): string {
  if (!id) return "—";
  return INSTRUMENT_LABEL[id] || id;
}

export function themeDisplay(id?: string | null, fallback?: string | null): string {
  if (!id) return fallback || "—";
  return THEME_DISPLAY[id] || fallback || id;
}

export function conceptDisplay(name?: string | null): string {
  if (!name) return "—";
  return name.charAt(0).toUpperCase() + name.slice(1);
}
