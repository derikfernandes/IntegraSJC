import Link from "next/link";
import { db } from "@/lib/data";

export default function HomePage() {
  const { manifest, diagnostics, analyses } = db();
  const c = manifest.counts;
  const high = diagnostics.filter((d) => d.severity === "alta");
  return (
    <>
      <h1>Visão geral</h1>
      <p className="lead">
        Base de conhecimento montada só com as quatro planilhas entregues. Relações
        documentadas vêm da própria planilha. Relações inferidas são proximidade de
        fenômeno e permanecem pendentes de validação humana. Equivalência não foi
        confirmada nesta entrega.
      </p>
      <div className="grid cards">
        {[
          ["Registros de origem", c.sourceRecords],
          ["Indicadores", c.indicators],
          ["Perguntas IEGM", c.questions],
          ["Requisitos IEGM", c.requirements],
          ["Candidatos ISO", c.twinCandidates],
          ["Relações", c.relations],
          ["Relações inferidas pendentes", c.pendingValidation],
          ["Bloqueados", c.blockedIndicators],
        ].map(([k, v]) => (
          <div className="card" key={String(k)}>
            <div className="k">{k}</div>
            <div className="v">{v}</div>
          </div>
        ))}
      </div>

      <h2>Cobertura</h2>
      <div className="grid cards">
        <div className="card"><div className="k">IEGM</div><div className="v">{c.iegmRows}</div><div className="small muted">linhas</div></div>
        <div className="card"><div className="k">ISO</div><div className="v">{c.isoIndicators}</div><div className="small muted">indicadores em 4 normas</div></div>
        <div className="card"><div className="k">PPA</div><div className="v">144</div><div className="small muted">indicadores · {c.ppaActions} ações sem nome</div></div>
        <div className="card"><div className="k">SEQV</div><div className="v">{c.seqvStrategies}</div><div className="small muted">estratégias do ciclo 3</div></div>
      </div>

      <h2>Alertas de qualidade</h2>
      {high.map((d) => (
        <div className="alert high" key={d.id}>
          <strong>{d.title}</strong>
          <div className="small">{d.detail}</div>
        </div>
      ))}
      <p className="small">
        As 1.888 relações inferidas nascem pendentes no JSON. A fila de validação
        mostra só candidatos, equivalências parciais, contribuições e contradições.
        {" "}
        <Link href="/diagnosticos">Ver todos os diagnósticos</Link>
        {" · "}
        <Link href="/gemeos">Abrir gêmeos lado a lado</Link>
      </p>

      <h2>Método desta entrega</h2>
      <div className="card">
        <p className="small muted">
          Ontologia {manifest.ontologyVersion} · gerado em {manifest.generatedAt}. A
          classificação e o cruzamento foram feitos pela IA do Cursor sobre os
          registros carregados. Limites e o caso 23.01 estão em Diagnósticos e no
          arquivo de análises.
        </p>
        <ul className="small">
          {((analyses[0] as { method?: string[] })?.method || []).map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </div>
    </>
  );
}
