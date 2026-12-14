# 0005. Limites de profundidade e de complexidade

- **Status:** aceita, com limite conhecido
- **Data:** 2026-12-13
- **Aula:** 13-12

## Contexto

Os tipos `Author` e `Post` apontam um para o outro (`Author.posts`, `Post.author`). Um cliente pode montar `authors > posts > author > posts > ...` tão fundo quanto quiser, ou pedir listas grandes. A RN06 pede que uma query acima do limite seja recusada **antes de executar**.

## Decisão

- **Profundidade máxima 5**, por uma regra de validação própria (`depthLimit`, com `ValidationContext` do graphql-js), registrada em `validationRules`. Conta campos dentro de fragments, não soma nível para fragment em si e ignora campos de introspecção. A recusa sai como `GRAPHQL_VALIDATION_FAILED`, HTTP 400.
- **Complexidade máxima 100**, por um plugin do Apollo (`ComplexityPlugin`, com `@Plugin()`) que usa `getComplexity` do `graphql-query-complexity` 2 no `didResolveOperation`. Cada campo custa 1; a query `authors` custa `1 + filhos × perPage`; introspecção custa 0. A recusa sai como `QUERY_TOO_COMPLEX`, HTTP 400.

## Alternativas

- **`graphql-depth-limit`.** Rejeitada: última versão (1.1.0) de 2017, sem manutenção.
- **Regra de validação `createComplexityRule`.** Não usada porque o `validationRules` do Apollo não recebe as variáveis da requisição, e o custo da `authors` depende de `perPage`, que pode vir por variável. O plugin recebe `request.variables`. É também o formato da doc do Nest.
- **Limite por tempo de execução ou por taxa (rate limit).** Complementares; ficam fora do módulo.

## Consequências

- Queries recusadas não chegam ao banco (o e2e confere 0 consultas SQL).
- O erro precisa de `code` e `http.status` explícitos; sem eles, o `formatError` da ADR 0003 mascararia a recusa como `Internal server error` (500).
- **Limite:** o `graphql-ws` executa queries e mutations também, fora do pipeline do Apollo. O `@nestjs/apollo` 14 aplica `validationRules` às operações do WebSocket, mas plugins do Apollo não rodam nelas. A profundidade vale no WebSocket; a complexidade, não.
- Os números (5 e 100) são pontos de partida; ajustar exige olhar as queries reais dos clientes.
