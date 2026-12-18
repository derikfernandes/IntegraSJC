import { ValidationWorkspace } from "@/components/ValidationWorkspace";
import { db } from "@/lib/data";
import { validationQueue } from "@/lib/queue";

export default async function ValidationPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  const items = validationQueue();
  const { manifest } = db();
  return (
    <>
      <div className="page-head">
        <h1>Validação humana</h1>
        <p>
          Cada item mostra o que está pendente, as duas entidades pelo nome, a evidência
          de arquivo, aba e linha, e a justificativa. A pessoa aceita, rejeita ou corrige.
          A fila tem {items.length} itens. As outras relações inferidas de tema e mensuração
          também nascem pendentes no JSON e não entram nesta lista, para não misturar
          classificação com cruzamento. Ontologia {manifest.ontologyVersion}.
        </p>
      </div>
      <ValidationWorkspace items={items} initialId={id} />
    </>
  );
}
