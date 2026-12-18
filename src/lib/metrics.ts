import { db } from "./data";
import { pendingQueueCount } from "./queue";

export type MetricCard = {
  key: string;
  label: string;
  value: number;
  hint: string;
  href?: string;
  tone: "blue" | "teal" | "violet" | "amber" | "rose" | "slate";
};

export function intelligenceMetrics(): MetricCard[] {
  const c = db().manifest.counts;
  const instruments = db().instruments.instruments.length;
  return [
    { key: "instrumentos", label: "Instrumentos", value: instruments, hint: "nesta entrega", href: "/instrumentos", tone: "blue" },
    { key: "indicadores", label: "Indicadores", value: c.indicators, hint: "quatro bases", href: "/entidades?tipo=Indicador", tone: "teal" },
    { key: "entidades", label: "Entidades", value: c.entities, hint: "catálogo", href: "/entidades", tone: "violet" },
    { key: "relacoes", label: "Relações", value: c.relations, hint: `${c.relationsDocumented} documentadas`, href: "/", tone: "slate" },
    { key: "inferidas", label: "Inferidas", value: c.relationsInferred, hint: "pendentes no JSON", href: "/validacao", tone: "amber" },
    { key: "fila", label: "Fila de validação", value: pendingQueueCount(), hint: "para revisão humana", href: "/validacao", tone: "rose" },
    { key: "gemeos", label: "Gêmeos ISO", value: c.twinCandidates, hint: "título igual", href: "/gemeos", tone: "blue" },
    { key: "bloqueados", label: "Bloqueados", value: c.blockedIndicators, hint: "fora da análise", href: "/diagnosticos", tone: "rose" },
  ];
}
