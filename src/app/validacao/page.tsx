import { ValidationQueue } from "@/components/ValidationQueue";
import { db, instrumentLabel, labelOf } from "@/lib/data";

function queueLabel(id: string): string {
  const e = db().entityById.get(id);
  if (!e) return id;
  const inst = e.instrument ? instrumentLabel(e.instrument) : "";
  const code = e.code ? ` · ${e.code}` : "";
  return `${inst ? inst + code + " — " : ""}${labelOf(id)}`;
}

export default function ValidationPage() {
  const { relations, manifest } = db();
  const queueTypes = new Set([
    "candidato_gemeo",
    "evidencia_insuficiente",
    "equivalencia_parcial",
    "contribuicao",
    "contradicao_descricao",
  ]);
  const items = relations
    .filter((r) => r.status === "pendente" || queueTypes.has(r.type))
    .filter((r) => queueTypes.has(r.type) || (r.origin === "inferida" && r.type === "relacao_tematica" && r.from.startsWith("ind:") && r.to.startsWith("ind:")))
    .map((r) => ({
      id: r.id,
      from: r.from,
      to: r.to,
      fromLabel: queueLabel(r.from),
      toLabel: queueLabel(r.to),
      type: r.type,
      origin: r.origin,
      justification: r.justification,
      confidence: r.confidence,
    }));
  return (
    <>
      <h1>Fila de validação</h1>
      <p className="lead">
        Esta fila mostra candidatos, equivalências parciais, contribuições e
        contradições. As demais relações inferidas (tema e mensuração) também
        nascem pendentes no JSON, mas não entram nesta lista para não misturar
        classificação com cruzamento. Ontologia{" "}
        {manifest.ontologyVersion}. Não há banco nesta fase: o histórico humano
        desta interface fica no navegador; o JSON versionado no código preserva o
        estado inicial.
      </p>
      <ValidationQueue items={items} />
    </>
  );
}
