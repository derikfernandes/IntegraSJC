import Link from "next/link";
import { notFound } from "next/navigation";
import { db, displayName, entityCode, instrumentLabel, labelOf, ORIGIN_LABEL, REL_LABEL, TYPE_LABEL } from "@/lib/data";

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
  const rels = data.relsByEntity.get(id) || [];

  return (
    <>
      <div className="crumb"><Link href="/entidades">Entidades</Link></div>
      <div className="page-head">
        <h1>{displayName(e)}</h1>
        <p>
          {TYPE_LABEL[e.type] || e.type}
          {e.instrument ? ` · ${instrumentLabel(e.instrument)}` : ""}
          {entityCode(e.code) ? ` · ${entityCode(e.code)}` : ""}
        </p>
      </div>
      {e.blockedForAnalysis ? <div className="alert high">{e.blockReason || "Bloqueado para análise."}</div> : null}
      {e.nameOrigin ? <div className="alert">{e.nameOrigin.charAt(0).toUpperCase() + e.nameOrigin.slice(1)}. O nome-chave não descreve o conteúdo da ação.</div> : null}
      {(e.notes || []).map((n) => (
        <div className="alert" key={n}>{n}</div>
      ))}

      <div className="split">
        <div className="card">
          <h2>Leitura normalizada</h2>
          <table>
            <tbody>
              {[
                ["Instrumento", e.instrument ? instrumentLabel(e.instrument) : undefined],
                ["Código", entityCode(e.code) || undefined],
                ["Grupo / programa", e.group || (e.program ? `${e.program} · ${labelOf(`prog:ppa:${e.program}`)}` : undefined)],
                ["Unidade", e.unit],
                ["Tema", e.theme ? labelOf(e.theme) : undefined],
                ["Conceito", e.concept ? labelOf(e.concept) : undefined],
                ["Organização", e.organization ? labelOf(e.organization) : e.type === "Acao" ? "A linha da ação não traz nome de organização; só códigos de órgão, UO e UE no registro original." : undefined],
                ["Metas físicas (4 anos)", e.metasFisicas ? e.metasFisicas.map((v) => String(v ?? "—")).join(" · ") : undefined],
                ["Custos financeiros (4 anos)", e.custos ? e.custos.map((v) => formatNumber(v)).join(" · ") : undefined],
                ["Tipo da receita", e.tipo],
                ["Valores da receita (4 anos)", e.valores ? e.valores.map((v) => formatNumber(v)).join(" · ") : undefined],
                ["Segmento ISO", e.segment],
                ["Classificação", e.classificationOrigin ? ORIGIN_LABEL[e.classificationOrigin] || e.classificationOrigin : undefined],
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
          {e.methodology ? (
            <>
              <h2>Metodologia</h2>
              <p className="small">{e.methodology}</p>
              {e.methodologyNote ? <p className="muted small">{e.methodologyNote}</p> : null}
            </>
          ) : null}
          {e.answer != null && e.answer !== "" ? (
            <>
              <h2>Resposta registrada</h2>
              <pre className="raw">{String(e.answer)}</pre>
            </>
          ) : null}
          {results.length > 0 ? (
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
          ) : null}
          <p><Link className="btn primary" href={`/?id=${encodeURIComponent(id)}`}>Explorar no grafo</Link></p>
        </div>
        <div className="card">
          <h2>Registro original</h2>
          {recs.length === 0 ? <p className="muted">Sem registro de origem associado.</p> : null}
          {recs.map((r) => (
            <div key={r!.id} style={{ marginBottom: "0.8rem" }}>
              <div className="small">{r!.file} · aba {r!.sheet} · linha {r!.row}</div>
              <pre className="raw">{JSON.stringify(r!.raw, null, 2)}</pre>
            </div>
          ))}
        </div>
      </div>

      <h2>Relações ({rels.length})</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Tipo</th><th>De</th><th>Para</th><th>Origem</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rels.slice(0, 80).map((rel) => (
              <tr key={rel.id}>
                <td>{REL_LABEL[rel.type] || rel.type}</td>
                <td className="small"><Link href={`/entidades/${encodeURIComponent(rel.from)}`}>{labelOf(rel.from)}</Link></td>
                <td className="small"><Link href={`/entidades/${encodeURIComponent(rel.to)}`}>{labelOf(rel.to)}</Link></td>
                <td><span className={`badge ${rel.origin === "documentada" ? "doc" : "inf"}`}>{ORIGIN_LABEL[rel.origin] || rel.origin}</span></td>
                <td className="small">{rel.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rels.length > 80 ? <p className="note">Mostrando 80 de {rels.length} relações. O grafo abre o recorte desta entidade.</p> : null}
    </>
  );
}
