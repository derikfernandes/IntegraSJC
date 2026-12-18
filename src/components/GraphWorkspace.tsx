"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GraphEdge, GraphNode, GraphSlice, SearchHit } from "@/lib/graph-model";
import { START_POINTS } from "@/lib/graph-model";
import { ORIGIN_LABEL, REL_COLOR, REL_LABEL, TYPE_COLOR, TYPE_LABEL } from "@/lib/labels";

type OriginFilter = "todas" | "documentada" | "inferida";

function placeLabel(
  node: GraphNode,
  p: { x: number; y: number; angle: number },
  r: number,
  label: string,
  width: number,
  height: number,
  seed: string,
) {
  if (node.id === seed) return { x: p.x, y: p.y + r + 16, anchor: "middle" as const };
  const estimate = label.length * 6.2;
  let anchor: "start" | "end" = Math.cos(p.angle) >= 0 ? "start" : "end";
  let x = p.x + Math.cos(p.angle) * (r + 10);
  let y = p.y + Math.sin(p.angle) * (r + 12) + 4;
  if (anchor === "start" && x + estimate > width - 8) {
    anchor = "end";
    x = p.x - 8;
  }
  if (anchor === "end" && x - estimate < 8) {
    anchor = "start";
    x = p.x + 8;
  }
  y = Math.min(Math.max(y, 14), height - 8);
  return { x, y, anchor };
}

function shortLabel(node: GraphNode): string {
  if (node.instrumentLabel && node.code) return `${node.instrumentLabel} · ${node.code}`;
  if (node.type === "Organizacao" && node.name.includes(" · ")) return node.name.split(" · ")[0];
  return node.name.length > 36 ? `${node.name.slice(0, 34)}…` : node.name;
}

function layoutNodes(nodes: GraphNode[], seed: string, width: number, height: number) {
  const cx = width / 2;
  const cy = height / 2;
  const pos = new Map<string, { x: number; y: number; angle: number }>();
  pos.set(seed, { x: cx, y: cy, angle: -Math.PI / 2 });
  const others = nodes.filter((n) => n.id !== seed);
  const radius = Math.max(118, Math.min(width * 0.28, height * 0.30));
  others.forEach((node, i) => {
    const angle = (Math.PI * 2 * i) / Math.max(others.length, 1) - Math.PI / 2;
    const ring = radius + (others.length > 14 && i % 2 === 1 ? 46 : 0);
    pos.set(node.id, {
      x: cx + Math.cos(angle) * ring,
      y: cy + Math.sin(angle) * ring,
      angle,
    });
  });
  return pos;
}

export function GraphWorkspace({
  slice,
  index,
}: {
  slice: GraphSlice;
  index: SearchHit[];
}) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 900, h: 560 });
  const [query, setQuery] = useState("");
  const [instrument, setInstrument] = useState("");
  const [organization, setOrganization] = useState("");
  const [origin, setOrigin] = useState<OriginFilter>("todas");
  const [typesOff, setTypesOff] = useState<Record<string, boolean>>({});
  const [relsOff, setRelsOff] = useState<Record<string, boolean>>({});
  const [selectedId, setSelectedId] = useState(slice.seed);
  const [selectedEdge, setSelectedEdge] = useState<GraphEdge | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  useEffect(() => {
    setSelectedId(slice.seed);
    setSelectedEdge(null);
    setView({ x: 0, y: 0, k: 1 });
  }, [slice.seed]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const nodeById = useMemo(() => new Map(slice.nodes.map((n) => [n.id, n])), [slice.nodes]);
  const instruments = useMemo(
    () => [...new Set(slice.nodes.map((n) => n.instrument).filter(Boolean))],
    [slice.nodes],
  );
  const organizations = useMemo(
    () => [...new Set(slice.nodes.map((n) => n.organization).filter(Boolean))],
    [slice.nodes],
  );
  const entityTypes = useMemo(() => [...new Set(slice.nodes.map((n) => n.type))], [slice.nodes]);
  const relationTypes = useMemo(() => [...new Set(slice.edges.map((e) => e.type))], [slice.edges]);

  const visibleEdges = useMemo(() => {
    return slice.edges.filter((edge) => {
      if (relsOff[edge.type]) return false;
      if (origin !== "todas" && edge.origin !== origin) return false;
      const a = nodeById.get(edge.from);
      const b = nodeById.get(edge.to);
      if (!a || !b) return false;
      if (typesOff[a.type] || typesOff[b.type]) return false;
      if (instrument && a.instrument !== instrument && b.instrument !== instrument && a.id !== slice.seed && b.id !== slice.seed) {
        return false;
      }
      if (organization && a.organization !== organization && b.organization !== organization && a.id !== slice.seed && b.id !== slice.seed) {
        return false;
      }
      return true;
    });
  }, [slice, relsOff, origin, typesOff, instrument, organization, nodeById]);

  const visibleNodes = useMemo(() => {
    const ids = new Set<string>([slice.seed]);
    for (const edge of visibleEdges) {
      ids.add(edge.from);
      ids.add(edge.to);
    }
    return slice.nodes.filter((node) => ids.has(node.id) && (node.id === slice.seed || !typesOff[node.type]));
  }, [slice, visibleEdges, typesOff]);

  const positions = useMemo(
    () => layoutNodes(visibleNodes, slice.seed, size.w, size.h),
    [visibleNodes, slice.seed, size.w, size.h],
  );

  const selected = nodeById.get(selectedId) || nodeById.get(slice.seed);
  const selectedRels = visibleEdges.filter((edge) => edge.from === selected?.id || edge.to === selected?.id);
  const visibleNeighborCount = Math.max(0, visibleNodes.length - 1);
  const showAllLabels = visibleNodes.length <= 16;

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return index
      .filter((hit) => `${hit.name} ${hit.code} ${hit.instrumentLabel}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [index, query]);

  function openSeed(id: string) {
    setQuery("");
    router.push(`/?id=${encodeURIComponent(id)}`);
  }

  function clearFilters() {
    setInstrument("");
    setOrganization("");
    setOrigin("todas");
    setTypesOff({});
    setRelsOff({});
    setQuery("");
  }

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY > 0 ? 0.92 : 1.08;
      setView((v) => ({ ...v, k: Math.min(2.4, Math.max(0.45, v.k * factor)) }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const typeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const node of visibleNodes) counts.set(node.type, (counts.get(node.type) || 0) + 1);
    return counts;
  }, [visibleNodes]);

  return (
    <div className="explore">
      <aside className="panel filters-panel">
        <h2>Exploração</h2>
        <p className="note">O grafo abre a partir de uma entidade. A base inteira não é desenhada de uma vez.</p>

        <div className="filter-block">
          <label className="field-label" htmlFor="busca-grafo">Buscar entidade</label>
          <input
            id="busca-grafo"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nome, código ou instrumento"
          />
          {suggestions.length > 0 && (
            <div className="suggest">
              {suggestions.map((hit) => (
                <button key={hit.id} type="button" onClick={() => openSeed(hit.id)}>
                  {hit.name}
                  <small>
                    {TYPE_LABEL[hit.type] || hit.type}
                    {hit.instrumentLabel ? ` · ${hit.instrumentLabel}` : ""}
                    {hit.code ? ` · ${hit.code}` : ""}
                  </small>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="filter-block">
          <div className="field-label">Recortes iniciais</div>
          <div className="chip-row">
            {START_POINTS.map((point) => (
              <button key={point.id} type="button" className="chip" onClick={() => openSeed(point.id)}>
                {point.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-block">
          <label className="field-label" htmlFor="filtro-instrumento">Instrumento no recorte</label>
          <select id="filtro-instrumento" value={instrument} onChange={(e) => setInstrument(e.target.value)}>
            <option value="">Todos</option>
            {instruments.map((id) => (
              <option key={id} value={id}>
                {slice.nodes.find((n) => n.instrument === id)?.instrumentLabel || id}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-block">
          <label className="field-label" htmlFor="filtro-org">Organização no recorte</label>
          <select id="filtro-org" value={organization} onChange={(e) => setOrganization(e.target.value)}>
            <option value="">Todas</option>
            {organizations.map((id) => (
              <option key={id} value={id}>
                {slice.nodes.find((n) => n.organization === id)?.organizationLabel || id}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-block">
          <div className="field-label">Origem da relação</div>
          <select value={origin} onChange={(e) => setOrigin(e.target.value as OriginFilter)}>
            <option value="todas">Documentada e inferida</option>
            <option value="documentada">Só documentada</option>
            <option value="inferida">Só inferida</option>
          </select>
        </div>

        <div className="filter-block">
          <div className="field-label">Tipo de entidade</div>
          <div className="check-list">
            {entityTypes.map((type) => (
              <label className="check" key={type}>
                <input
                  type="checkbox"
                  checked={!typesOff[type]}
                  onChange={() => setTypesOff((prev) => ({ ...prev, [type]: !prev[type] }))}
                />
                <span className="swatch" style={{ background: TYPE_COLOR[type] || "#64748b" }} />
                <span>{TYPE_LABEL[type] || type}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="filter-block">
          <div className="field-label">Tipo de relação</div>
          <div className="check-list">
            {relationTypes.map((type) => (
              <label className="check" key={type}>
                <input
                  type="checkbox"
                  checked={!relsOff[type]}
                  onChange={() => setRelsOff((prev) => ({ ...prev, [type]: !prev[type] }))}
                />
                <span className="swatch" style={{ background: REL_COLOR[type] || "#64748b" }} />
                <span>{REL_LABEL[type] || type}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="filter-block">
          <button type="button" className="btn" onClick={clearFilters}>Limpar filtros</button>
        </div>
        <p className="note">
          {visibleNodes.length} nós e {visibleEdges.length} relações visíveis. {visibleNeighborCount} de {slice.neighborTotal} vizinhos do nó central aparecem com os filtros atuais.
          {slice.omittedNeighbors > 0
            ? ` ${slice.omittedNeighbors} vizinhos ficaram de fora do limite de 40.`
            : ""}
        </p>
      </aside>

      <section className="panel canvas-wrap">
        <div className="canvas-toolbar">
          <div>
            <div className="title">{nodeById.get(slice.seed)?.name || slice.seed}</div>
            <div className="small muted">
              {TYPE_LABEL[nodeById.get(slice.seed)?.type || ""] || nodeById.get(slice.seed)?.type}
              {nodeById.get(slice.seed)?.instrumentLabel ? ` · ${nodeById.get(slice.seed)?.instrumentLabel}` : ""}
              {nodeById.get(slice.seed)?.code ? ` · ${nodeById.get(slice.seed)?.code}` : ""}
            </div>
          </div>
          <div className="canvas-actions">
            <button type="button" className="btn" onClick={() => setView({ x: 0, y: 0, k: 1 })}>Enquadrar</button>
            <button type="button" className="btn" onClick={() => setView((v) => ({ ...v, k: Math.min(2.2, v.k + 0.15) }))}>Aproximar</button>
            <button type="button" className="btn" onClick={() => setView((v) => ({ ...v, k: Math.max(0.5, v.k - 0.15) }))}>Afastar</button>
          </div>
        </div>
        <div
          className="graph-stage"
          ref={stageRef}
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("[data-node]")) return;
            drag.current = { x: event.clientX, y: event.clientY, vx: view.x, vy: view.y };
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            setView((v) => ({
              ...v,
              x: drag.current!.vx + (event.clientX - drag.current!.x),
              y: drag.current!.vy + (event.clientY - drag.current!.y),
            }));
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
        >
          <svg viewBox={`0 0 ${size.w} ${size.h}`} role="img" aria-label="Grafo contextualizado">
            <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
              {visibleEdges.map((edge) => {
                const a = positions.get(edge.from);
                const b = positions.get(edge.to);
                if (!a || !b) return null;
                const active = selectedEdge?.id === edge.id;
                return (
                  <line
                    key={edge.id}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={edge.origin === "documentada" ? "#1d4ed8" : "#4338ca"}
                    strokeDasharray={edge.origin === "inferida" ? "6 4" : undefined}
                    strokeWidth={active ? 2.6 : 1.4}
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedEdge(edge);
                    }}
                  >
                    <title>{`${REL_LABEL[edge.type] || edge.type} · ${ORIGIN_LABEL[edge.origin] || edge.origin}`}</title>
                  </line>
                );
              })}
              {visibleNodes.map((node) => {
                const p = positions.get(node.id);
                if (!p) return null;
                const selectedNode = node.id === selectedId;
                const r = node.id === slice.seed ? 14 : selectedNode ? 11 : 8;
                const label = shortLabel(node);
                const showLabel = showAllLabels || node.id === slice.seed || node.id === selectedId || node.id === hoverId;
                const placed = placeLabel(node, p, r, label, size.w, size.h, slice.seed);
                return (
                  <g
                    key={node.id}
                    data-node="1"
                    onMouseEnter={() => setHoverId(node.id)}
                    onMouseLeave={() => setHoverId(null)}
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedId(node.id);
                      setSelectedEdge(null);
                    }}
                    onDoubleClick={() => openSeed(node.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={r}
                      fill={node.blocked ? "#b91c1c" : TYPE_COLOR[node.type] || "#475569"}
                      stroke={selectedNode || node.id === slice.seed ? "#0f172a" : "#fff"}
                      strokeWidth={selectedNode ? 2.5 : 1.5}
                    />
                    {showLabel && (
                      <text
                        x={placed.x}
                        y={placed.y}
                        textAnchor={placed.anchor}
                        fontSize="11"
                        fill="#1e293b"
                        stroke="#fbfcfe"
                        strokeWidth="3"
                        paintOrder="stroke"
                      >
                        {label}
                      </text>
                    )}
                    <title>{`${node.name}${node.blocked ? " · bloqueado" : ""}`}</title>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
        <div className="legend-bar">
          {[...typeCounts.entries()].map(([type, count]) => (
            <span className="legend-item" key={type}>
              <span className="swatch" style={{ background: TYPE_COLOR[type] || "#64748b" }} />
              {TYPE_LABEL[type] || type} · {count}
            </span>
          ))}
          <span className="legend-item"><span className="line-doc" /> Documentada</span>
          <span className="legend-item"><span className="line-inf" /> Inferida</span>
        </div>
      </section>

      <aside className="panel detail-panel">
        {selected ? (
          <>
            <div className="small muted">{TYPE_LABEL[selected.type] || selected.type}</div>
            <h2>{selected.name}</h2>
            <div>
              {selected.instrumentLabel ? <span className="badge">{selected.instrumentLabel}</span> : null}
              {selected.code ? <span className="badge">{selected.code}</span> : null}
              {selected.blocked ? <span className="badge block">Bloqueado</span> : null}
            </div>
            {selected.blockReason ? <div className="alert high">{selected.blockReason}</div> : null}
            <dl className="meta-list">
              <div><span className="lk">Organização</span><span>{selected.organizationLabel || "não informada"}</span></div>
              <div><span className="lk">Tema</span><span>{selected.themeLabel || "—"}</span></div>
              <div><span className="lk">Conceito</span><span>{selected.conceptLabel || "—"}</span></div>
              <div><span className="lk">Unidade</span><span>{selected.unit || "não informada na planilha"}</span></div>
            </dl>
            {selected.methodology ? <p className="small">{selected.methodology}</p> : null}
            <div className="actions">
              <button type="button" className="btn primary" onClick={() => openSeed(selected.id)}>Explorar este nó</button>
              <Link className="btn" href={`/entidades/${encodeURIComponent(selected.id)}`}>Abrir ficha</Link>
            </div>
            {selectedEdge ? (
              <div className="rel-mini">
                <strong>{REL_LABEL[selectedEdge.type] || selectedEdge.type}</strong>
                <div>
                  <span className={`badge ${selectedEdge.origin === "documentada" ? "doc" : "inf"}`}>
                    {ORIGIN_LABEL[selectedEdge.origin] || selectedEdge.origin}
                  </span>
                  <span className="badge">{selectedEdge.status}</span>
                  {selectedEdge.confidence != null ? <span className="badge">confiança {selectedEdge.confidence}</span> : null}
                </div>
                <p className="small">{selectedEdge.justification}</p>
                {selectedEdge.origin === "inferida" && selectedEdge.type === "contribuicao" ? (
                  <p className="note">Contribuição inferida: hipótese, não causa comprovada.</p>
                ) : null}
                <Link href={`/validacao?id=${encodeURIComponent(selectedEdge.id)}`}>Abrir na validação</Link>
              </div>
            ) : null}
            <div className="rel-mini">
              <strong>Relações no recorte</strong>
              {selectedRels.length === 0 ? <p className="note">Nenhuma relação visível com os filtros atuais.</p> : null}
              {selectedRels.map((edge) => {
                const other = edge.from === selected.id ? edge.to : edge.from;
                const otherNode = nodeById.get(other);
                return (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(other);
                      setSelectedEdge(edge);
                    }}
                  >
                    <span className={`badge ${edge.origin === "documentada" ? "doc" : "inf"}`}>
                      {ORIGIN_LABEL[edge.origin] || edge.origin}
                    </span>
                    {REL_LABEL[edge.type] || edge.type}
                    <div className="small">{otherNode?.name || other}</div>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <p className="muted">Selecione um nó para ver a ficha.</p>
        )}
      </aside>
    </div>
  );
}
