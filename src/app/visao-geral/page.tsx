import Link from "next/link";
import { MetricCards } from "@/components/MetricCards";
import { db, labelOf } from "@/lib/data";
import { intelligenceMetrics } from "@/lib/metrics";

function readableTitle(title: string): string {
  return title.replace(/\b(?:ind|perg|req|acao|org|conceito|tema|prog):[A-Za-z0-9:._-]+/g, (id) => {
    const name = labelOf(id);
    return name === id ? id : name;
  });
}

export default function OverviewPage() {
  const { manifest, diagnostics, analyses, instruments } = db();
  const c = manifest.counts;
  const high = diagnostics.filter((d) => d.severity === "alta");
  const method = (analyses[0] as { method?: string[] })?.method || [];

  return (
    <>
      <div className="page-head">
        <h1>Visão geral</h1>
        <p>
          Cobertura das quatro planilhas entregues e alertas de qualidade. Os números abaixo
          saem do manifesto da carga. A fila de validação reúne candidatos, equivalências
          parciais, contribuições, contradições e relações temáticas inferidas entre indicadores.
        </p>
      </div>
      <MetricCards items={intelligenceMetrics()} />

      <h2>Cobertura</h2>
      <div className="grid cards">
        <div className="card"><div className="small muted">IEGM</div><strong>{c.iegmRows}</strong><div className="small muted">linhas</div></div>
        <div className="card"><div className="small muted">ISO</div><strong>{c.isoIndicators}</strong><div className="small muted">indicadores em 4 normas</div></div>
        <div className="card"><div className="small muted">PPA</div><strong>144</strong><div className="small muted">indicadores · {c.ppaActions} ações sem nome na planilha</div></div>
        <div className="card"><div className="small muted">SEQV</div><strong>{c.seqvStrategies}</strong><div className="small muted">estratégias do ciclo 3</div></div>
        <div className="card"><div className="small muted">Instrumentos</div><strong>{instruments.instruments.length}</strong><div className="small muted">IEGM, PPA, quatro normas ISO e PE SEQV</div></div>
        <div className="card"><div className="small muted">Registros de origem</div><strong>{c.sourceRecords}</strong><div className="small muted">arquivo, aba e linha preservados</div></div>
      </div>

      <h2>Alertas de qualidade</h2>
      {high.map((d) => (
        <div className="alert high" key={d.id}>
          <strong>{readableTitle(d.title)}</strong>
          <div className="small">{d.detail}</div>
        </div>
      ))}
      <p className="small">
        As {c.pendingValidation.toLocaleString("pt-BR")} relações inferidas nascem pendentes no JSON.
        {" "}
        <Link href="/diagnosticos">Ver diagnósticos</Link>
        {" · "}
        <Link href="/gemeos">Abrir gêmeos lado a lado</Link>
        {" · "}
        <Link href="/validacao">Abrir validação</Link>
      </p>

      <h2>Método desta entrega</h2>
      <div className="card">
        <p className="small muted">
          Ontologia {manifest.ontologyVersion} · gerado em {manifest.generatedAt}. A classificação
          e o cruzamento foram feitos pela IA do Cursor sobre os registros carregados. Limites e o
          caso 23.01 estão em Diagnósticos.
        </p>
        <ul className="small">
          {method.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </>
  );
}
