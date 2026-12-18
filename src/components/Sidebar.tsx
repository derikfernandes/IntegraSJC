"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PendingBadge } from "./PendingBadge";

const GROUPS = [
  {
    label: "Exploração",
    links: [
      ["/", "Integra Intelligence"],
      ["/visao-geral", "Visão geral"],
    ],
  },
  {
    label: "Catálogos",
    links: [
      ["/instrumentos", "Instrumentos"],
      ["/entidades", "Entidades"],
      ["/gemeos", "Gêmeos e candidatos"],
    ],
  },
  {
    label: "Análise",
    links: [
      ["/diagnosticos", "Diagnósticos"],
      ["/validacao", "Validação"],
    ],
  },
] as const;

export function Sidebar({ queueIds }: { queueIds: string[] }) {
  const path = usePathname();
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">II</div>
        <div>
          <strong>Integra Intelligence</strong>
          <span>São José dos Campos</span>
        </div>
      </div>
      {GROUPS.map((group) => (
        <div className="nav-group" key={group.label}>
          <div className="nav-label">{group.label}</div>
          {group.links.map(([href, label]) => {
            const active =
              href === "/"
                ? path === "/" || path.startsWith("/grafo")
                : path === href || path.startsWith(`${href}/`);
            return (
              <Link key={href} href={href} className={active ? "nav-link active" : "nav-link"}>
                <span>{label}</span>
                {href === "/validacao" ? <PendingBadge ids={queueIds} /> : null}
              </Link>
            );
          })}
        </div>
      ))}
      <div className="sidebar-foot">
        Ontologia 0.1.0 · dados em JSON
        <br />
        Sem banco nesta fase
      </div>
    </aside>
  );
}
