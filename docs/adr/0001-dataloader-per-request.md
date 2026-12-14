# 0001. Um DataLoader por requisição, criado no `context` do GraphQL

- **Status:** aceita
- **Data:** 2026-12-13
- **Aula:** 13-03

## Contexto

O campo `Author.posts` (aula 13-02) é resolvido autor por autor. A query `authors { items { name posts { title } } }` com 3 autores fez 5 consultas SQL: 1 `COUNT`, 1 de autores e 3 de posts, uma por autor (o problema N+1). Com N autores na página, são 2 + N consultas.

O DataLoader junta as chamadas `load(id)` feitas na mesma volta do event loop numa só chamada à função de lote. Ele também guarda um cache. O README do DataLoader recomenda uma instância por requisição, porque um cache compartilhado entre usuários pode entregar a um usuário dados carregados para outro.

## Decisão

- O loader de posts por autor (`createPostsLoader`) é criado a cada requisição no `context` do `GraphQLModule`, que passou de `forRoot` para `forRootAsync` para receber a fábrica `'PostsLoaderFactory'` do `PostsModule` pela injeção de dependência.
- A função de lote chama `PostsPrismaRepository.findManyByAuthorIds(ids)` (um `WHERE "authorId" IN (...)`) e devolve os posts agrupados **na ordem das chaves**, com `[]` para autor sem post.
- O resolver lê o loader com `@Context('postsLoader')`.

## Alternativas

- **Provider com `Scope.REQUEST`.** Rejeitada: a doc do Nest recomenda o escopo singleton sempre que possível, avisa que provider request-scoped afeta a performance e que o escopo "sobe" pela cadeia de injeção (o resolver e os casos de uso virariam request-scoped também).
- **`include` do Prisma (join) na query de autores.** Rejeitada: carregaria posts mesmo quando o cliente não pede o campo `posts`, e acoplaria o resolver de autores à forma da query.

## Consequências

- A mesma query faz 3 consultas, qualquer que seja o número de autores na página (teste e2e "no máximo 3").
- O cache do loader vive só durante a requisição: não há dado velho entre requisições nem vazamento entre usuários.
- `Post.author` continua com uma consulta por post (N+1 no sentido inverso). Fica como próximo passo, com o mesmo padrão.

## Atualização (correção posterior, sem tag)

O `Post.author` passou a usar o mesmo padrão: `createAuthorsLoader` (`src/authors/loaders/authors.loader.ts`), criado a cada requisição no `context` como `authorsLoader`, com a fábrica `'AuthorsLoaderFactory'` do `AuthorsModule`. A função de lote chama `AuthorsPrismaRepository.findManyByIds(ids)` e devolve os autores **na ordem das chaves**; uma chave sem autor recebe um `NotFoundError` só para ela. O `PostsResolver` lê o loader com `@Context('authorsLoader')` e deixou de usar o `GetAuthorUsecase`.

A medição com a query `search` (6 posts publicados de 3 autores, teste `test/posts-author.e2e-spec.ts`) corrigiu a frase acima: o N+1 do `Post.author` não aparecia como 6 consultas, porque o Prisma Client já junta numa só as chamadas `findUnique` feitas na mesma volta do event loop com o mesmo formato. Antes do loader eram 4 consultas, e a última era `WHERE "Author"."id" IN ($1,...,$6)`, um parâmetro por post, com repetição. Com o loader continuam 4 consultas, e a última passa a ser `IN ($1,$2,$3)`, um parâmetro por autor. O ganho é não depender desse lote implícito do Prisma (que vale só para `findUnique` com o mesmo `where`/`select`), mandar cada autor uma vez e ter cache por requisição.

O loader de posts também mudou por causa da RN07 (rascunho visível só ao próprio autor): a chave passou a ser `{ authorId, viewerId }`. Ver a [ADR 0006](0006-draft-visibility-and-optional-guard.md).
