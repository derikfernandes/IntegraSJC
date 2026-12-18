"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/", "Visão geral"],
  ["/instrumentos", "Instrumentos"],
  ["/entidades", "Entidades"],
  ["/grafo", "Grafo"],
  ["/gemeos", "Gêmeos e candidatos"],
  ["/diagnosticos", "Diagnósticos"],
  ["/validacao", "Validação"],
];

export function Nav() {
  const path = usePathname();
  return (
    <aside className="nav">
      <div className="brand">
        Integra Intelligence
        <span>São José dos Campos</span>
      </div>
      <nav>
        {LINKS.map(([href, label]) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href} className={active ? "active" : ""}>
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
