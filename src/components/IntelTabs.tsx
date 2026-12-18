"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  ["/", "Exploração"],
  ["/entidades", "Entidades"],
  ["/gemeos", "Gêmeos"],
  ["/diagnosticos", "Diagnósticos"],
  ["/validacao", "Validação"],
] as const;

export function IntelTabs() {
  const path = usePathname();
  return (
    <nav className="tabs">
      {TABS.map(([href, label]) => {
        const active = href === "/" ? path === "/" || path.startsWith("/grafo") : path.startsWith(href);
        return (
          <Link key={href} href={href} className={active ? "active" : ""}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
