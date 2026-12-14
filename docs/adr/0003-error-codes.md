# 0003. Erros de domínio viram códigos no `extensions`

- **Status:** aceita
- **Data:** 2026-12-13
- **Aula:** 13-07

## Contexto

Os casos de uso lançam erros de domínio (`NotFoundError`, `ConflictError`, `BadRequestError`, `InvalidCredentialsError`, `ForbiddenError`). Sem tratamento, o Apollo entrega todos como `INTERNAL_SERVER_ERROR`, e o cliente não sabe distinguir "não existe" de "falhou". Ao mesmo tempo, um erro inesperado (banco fora do ar, bug) não deve expor a mensagem interna.

## Decisão

- Um ponto central, o `formatError` da config do `GraphQLModule` (`formatGraphQLError`), usa `unwrapResolverError` do `@apollo/server/errors` para chegar ao erro original e traduz: `NotFoundError` → `NOT_FOUND`, `ConflictError` → `CONFLICT`, `BadRequestError` → `BAD_USER_INPUT`, `InvalidCredentialsError` → `UNAUTHENTICATED` e `ForbiddenError` → `FORBIDDEN`.
- O que chega como `INTERNAL_SERVER_ERROR` vira a mensagem genérica `Internal server error`, sem `stacktrace`.
- Erros que já têm outro código (validação do GraphQL, exceções HTTP do Nest traduzidas pelo `@nestjs/apollo`, como o `UNAUTHENTICATED` do guard) passam sem mudança.
- `getAuthorById` passou a ser anulável, para que o erro de um campo não apague o resto da resposta (resposta parcial com `data` e `errors`).

## Alternativas

- **Filtro de exceção para GraphQL (`GqlExceptionFilter`).** Não foi o escolhido porque só vê erros lançados dentro dos resolvers. O `formatError` vê todos os erros da resposta e é o caminho que a doc do Apollo indica para mascarar e ajustar erros.
- **Lançar `GraphQLError` com código direto nos casos de uso.** Rejeitada: acoplaria o domínio ao GraphQL.

## Consequências

- Clientes podem decidir pelo `extensions.code`, que é estável, e não pela mensagem.
- Erros inesperados não vazam detalhes.
- O Nest ainda loga cada erro de domínio como `ERROR [ExceptionsHandler]` (o `ExternalExceptionFilter` do `@nestjs/core` loga todo `Error` que não é `HttpException`). É ruído no log, não no cliente; um filtro só para silenciar esse log fica como melhoria.
- Mudar a nulabilidade de um campo é mudança de contrato e precisa de aviso aos clientes.
