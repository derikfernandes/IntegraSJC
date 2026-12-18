# Integra Intelligence — São José dos Campos

Base de conhecimento estratégica municipal a partir de quatro planilhas:

- IEGM (arquivo 2024/2025)
- ISO 37120, 37122, 37123 e 37125 (PIT 2026)
- PPA 2026–2029
- Planejamento estratégico da SEQV, ciclo 3

Não há banco nesta fase. Os dados estão em JSON versionado no repositório.

## O que esta entrega faz

1. Carga fiel de todas as abas, com rastreio de arquivo, aba e linha.
2. Normalização: código ISO reconstruído, descrição oficial do PPA pela aba `Descricao_Unidade_Medida`, organizações unificadas.
3. Ontologia em JSON (`data/knowledge/`).
4. Classificação semântica e cruzamento feitos pela IA do Cursor, com método e limites em `data/knowledge/analyses.json`.
5. Interface Next.js no formato de produto: a tela inicial é a exploração do grafo contextualizado, com barra lateral, quantitativos, busca, filtros, legenda e painel da entidade. Catálogos, comparação de gêmeos, diagnósticos e validação humana usam nomes das entidades. A validação mostra pendência, evidência, justificativa e as ações aceitar, rejeitar e corrigir.

## Regras

- Não inventar dados ausentes.
- Relação documentada ≠ relação inferida.
- Equivalência só com evidência; senão candidato ou evidência insuficiente.
- PPA: a aba de leitura pode ter texto deslocado; a descrição oficial vem da lista.
- Ações do PPA sem nome recebem nome-chave.
- ISO 37125 entra como as outras normas (sem resultado nem metodologia na planilha).
- ISO 37120 23.01: a decisão manda usar a metodologia da aba `Todas as normas`. A leitura mostrou conflito real entre título, metodologia, segmento e série de resultados. O caso está bloqueado e documentado.
- Resultados anômalos ficam bloqueados para análise.
- BSC da SEQV: responsável só pela unidade; pessoas nomeadas não entram como entidade.
- Concessionárias e órgãos externos entram como organização responsável.
- ODS, PDDI, Plano de Gestão, Planos Municipais e POP não foram carregados e não são planejados nesta entrega.

## Como rodar

```bash
python3 scripts/pipeline.py
npm install
npm run dev
```

## Arquivos principais

- `data/raw/source-records.json` — registros originais
- `data/knowledge/entities.json` — entidades normalizadas
- `data/knowledge/relations.json` — relações documentadas e inferidas
- `data/knowledge/diagnostics.json` — lacunas e contradições
- `data/knowledge/analyses.json` — método, limites e ambiguidade do 23.01
- `data/knowledge/manifest.json` — quantitativos

Publicação: https://integrasjc.vercel.app/
