import Link from "next/link";
import { notFound } from "next/navigation";
import { db, instrumentLabel, labelOf, REL_LABEL, TYPE_LABEL } from "@/lib/data";

function formatNumber(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "number") return new Intl.NumberFormat("pt-BR").format(v);
  return String(v);
}

export default async function EntityDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = decodeURIComponent(rawId);
  const data = db();
  const e = data.entityById.get(id);
  if (!e) notFound();
  const recs = (e.sourceRecords || []).map((rid) => data.recordById.get(rid)).filter(Boolean);
  const results = data.resultsByIndicator.get(id) || [];
  const rels = (data.relsByEntity.get(id) || []).slice(0, 80);

  return (
    <>
      <p className="small"><Link href="/entidades">Entidades</Link></p>
      <h1>{e.name || e.sigla || e.id}</h1>
      <p className="lead">
        {TYPE_LABEL[e.type] || e.type} · {e.id}
        {e.blockedForAnalysis ? <> · <span className="badge block">bloqueado para análise</span></> : null}
      </p>
      {e.blockReason && <div className="alert high">{e.blockReason}</div>}
      {e.nameOrigin && <div className="alert">{e.nameOrigin.charAt(0).toUpperCase() + e.nameOrigin.slice(1)}. O nome-chave não descreve o conteúdo da ação.</div>}
      {(e.notes || []).map((n) => (
        <div className="alert" key={n}>{n}</div>
      ))}

      <div className="split">
        <div className="card">
          <h2>Leitura normalizada</h2>
          <table>
            <tbody>
              {[
                ["Instrumento", instrumentLabel(e.instrument)],
                ["Código", e.code],
                ["Grupo / programa", e.group || (e.program ? `${e.program} · ${labelOf(`prog:ppa:${e.program}`)}` : undefined)],
                ["Unidade", e.unit],
                ["Tema", e.theme ? labelOf(e.theme) : e.theme],
                ["Conceito", e.concept ? labelOf(e.concept) : e.concept],
                ["Organização", e.organization ? labelOf(e.organization) : e.type === "Acao" ? "A linha da ação não traz nome de organização; só códigos de órgão, UO e UE no registro original." : "—"],
                ["Metas físicas (4 anos)", e.metasFisicas ? e.metasFisicas.map((v) => String(v ?? "—")).join(" · ") : undefined],
                ["Custos financeiros (4 anos)", e.custos ? e.custos.map((v) => formatNumber(v)).join(" · ") : undefined],
                ["Segmento ISO", e.segment],
                ["Classificação", e.classificationOrigin],
                ["Tipo original", e.kind || e.dataType || e.controlType],
                ["Unidade responsável", e.responsibleUnit],
                ["Descrição da aba de leitura", e.leituraDescricao],
                ["Leitura deslocada", e.leituraDeslocada ? "sim" : e.leituraDeslocada === false ? "não" : undefined],
                ["Nome na aba de resultado", e.nameFromResultSheet],
                ["Metodologia adotada", e.adoptedName],
              ]
                .filter(([, v]) => v !== undefined && v !== null && v !== "")
                .map(([k, v]) => (
                  <tr key={String(k)}>
                    <th>{String(k)}</th>
                    <td className="small">{String(v)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          {e.methodology && (
            <>
              <h2>Metodologia</h2>
              <p className="small">{e.methodology}</p>
              <p className="muted small">{e.methodologyNote}</p>
            </>
          )}
          {e.answer != null && e.answer !== "" && (
            <>
              <h2>Resposta registrada</h2>
              <pre className="raw">{String(e.answer)}</pre>
            </>
          )}
          {results.length > 0 && (
            <>
              <h2>Resultados</h2>
              <ul className="small">
                {results.map((r) => (
                  <li key={r.id}>
                    {r.period}: {r.value !== undefined ? String(r.value) : `recente ${r.indiceRecente} · futuro ${r.indiceFuturo} · metas ${(r.metas || []).join(", ")}`}
                    {r.blockedForAnalysis ? " (bloqueado)" : ""}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="card">
          <h2>Registro original</h2>
          {recs.length === 0 && <p className="muted">Sem registro de origem associado.</p>}
          {recs.map((r) => (
            <div key={r!.id} style={{ marginBottom: "0.8rem" }}>
              <div className="small">
                {r!.file} · aba {r!.sheet} · linha {r!.row}
              </div>
              <pre className="raw">{JSON.stringify(r!.raw, null, 2)}</pre>
            </div>
          ))}
        </div>
      </div>

      <h2>Relações</h2>
      <p className="small">
        <Link href={`/grafo?id=${encodeURIComponent(id)}`}>Abrir grafo contextualizado</Link>
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Tipo</th><th>De</th><th>Para</th><th>Origem</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rels.map((rel) => (
              <tr key={rel.id}>
                <td>{REL_LABEL[rel.type] || rel.type}</td>
                <td className="small"><Link href={`/entidades/${encodeURIComponent(rel.from)}`}>{labelOf(rel.from)}</Link></td>
                <td className="small"><Link href={`/entidades/${encodeURIComponent(rel.to)}`}>{labelOf(rel.to)}</Link></td>
                <td><span className={`badge ${rel.origin === "documentada" ? "doc" : "inf"}`}>{rel.origin}</span></td>
                <td className="small">{rel.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
