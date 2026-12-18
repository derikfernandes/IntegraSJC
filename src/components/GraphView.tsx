"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Node = { id: string; label: string; type: string };
type Edge = {
  id: string;
  from: string;
  to: string;
  type: string;
  origin: string;
  status: string;
  confidence: number | null;
  justification: string;
};

export function GraphView({
  seed,
  nodes,
  edges,
  seeds,
}: {
  seed: string;
  nodes: Node[];
  edges: Edge[];
  seeds: { id: string; label: string }[];
}) {
  const [hover, setHover] = useState<Edge | null>(null);
  const layout = useMemo(() => {
    const cx = 360;
    const cy = 250;
    const others = nodes.filter((n) => n.id !== seed);
    const pos = new Map<string, { x: number; y: number }>();
    pos.set(seed, { x: cx, y: cy });
    others.forEach((n, i) => {
      const a = (Math.PI * 2 * i) / Math.max(others.length, 1) - Math.PI / 2;
      const r = 170 + (i % 3) * 18;
      pos.set(n.id, { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    });
    return pos;
  }, [nodes, seed]);

  return (
    <>
      <div className="filters">
        <select
          defaultValue={seed}
          onChange={(e) => {
            window.location.href = `/grafo?id=${encodeURIComponent(e.target.value)}`;
          }}
        >
          {seeds.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>
      <div className="legend small">
        <span className="badge doc">documentada</span>
        <span className="badge inf">inferida / hipótese</span>
        <span className="muted">O grafo abre a partir de um indicador, conceito ou organização e não desenha a base inteira.</span>
      </div>
      <div className="graph-box">
        <svg viewBox="0 0 720 520" width="100%" height="520">
          {edges.map((e) => {
            const a = layout.get(e.from);
            const b = layout.get(e.to);
            if (!a || !b) return null;
            return (
              <line
                key={e.id}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={e.origin === "documentada" ? "#1f7a6b" : "#3d4f9f"}
                strokeDasharray={e.origin === "inferida" ? "5 4" : undefined}
                strokeWidth={hover?.id === e.id ? 2.5 : 1.2}
                onMouseEnter={() => setHover(e)}
              />
            );
          })}
          {nodes.map((n) => {
            const p = layout.get(n.id);
            if (!p) return null;
            const fill = n.id === seed ? "#0d3b4c" : n.type === "Organizacao" ? "#1f7a6b" : n.type === "Conceito" ? "#b8860b" : "#3d5a6c";
            return (
              <g key={n.id}>
                <circle cx={p.x} cy={p.y} r={n.id === seed ? 16 : 10} fill={fill} />
                <title>{n.label || n.id}</title>
                <text x={p.x} y={p.y + 24} textAnchor="middle" fontSize="10" fill="#12202b">
                  {(n.label || n.id).length > 32 ? `${(n.label || n.id).slice(0, 30)}…` : (n.label || n.id)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {hover && (
        <div className="card" style={{ marginTop: "0.8rem" }}>
          <strong>{hover.type}</strong>{" "}
          <span className={`badge ${hover.origin === "documentada" ? "doc" : "inf"}`}>{hover.origin}</span>
          <span className="badge">{hover.status}</span>
          {hover.confidence != null && <span className="small muted"> confiança {hover.confidence}</span>}
          <p className="small">{hover.justification}</p>
          {hover.origin === "inferida" && hover.type === "contribuicao" && (
            <p className="small muted">Contribuição inferida: hipótese de gestão, não causa comprovada.</p>
          )}
        </div>
      )}
      <p className="small" style={{ marginTop: "0.8rem" }}>
        <Link href={`/entidades/${encodeURIComponent(seed)}`}>Abrir ficha do nó central</Link>
      </p>
    </>
  );
}
