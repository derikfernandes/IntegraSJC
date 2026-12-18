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
