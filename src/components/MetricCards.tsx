import Link from "next/link";
import type { MetricCard } from "@/lib/metrics";

export function MetricCards({ items }: { items: MetricCard[] }) {
  return (
    <div className="metrics">
      {items.map((item) => {
        const body = (
          <>
            <div className="k">{item.label}</div>
            <div className="v">{item.value.toLocaleString("pt-BR")}</div>
            <div className="h">{item.hint}</div>
          </>
        );
        return item.href ? (
          <Link key={item.key} href={item.href} className={`metric ${item.tone}`}>
            {body}
          </Link>
        ) : (
          <div key={item.key} className={`metric ${item.tone}`}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
