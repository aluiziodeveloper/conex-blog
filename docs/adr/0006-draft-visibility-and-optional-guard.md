# 0006. Rascunho visível só ao próprio autor (RN07) e guard opcional

- **Status:** aceita
- **Data:** 2026-12-13
- **Aula:** correção posterior ao módulo 13 (sem tag)

## Contexto

Até a tag `aula-13-13`, `getPostById` e `Author.posts` devolviam rascunhos (`published = false`) a qualquer cliente, com ou sem token. Só a busca da aula 13-09 filtrava os publicados. A regra nova, **RN07**, diz que um rascunho só é visível ao próprio autor.

As duas operações continuam abertas a quem não tem token, mas a resposta passa a depender de quem pede. O `GqlAuthGuard` da aula 13-06 não serve: ele recusa a requisição sem token. E o `Author.posts` é um resolver de campo, alcançado por várias queries (`authors`, `getAuthorById`, `search`, `Post.author`), não uma query só.

## Decisão

- **Regra num lugar só.** `src/posts/rules/post-visibility.ts` tem `canSeeDraftsOf(authorId, viewerId)` e `isPostVisibleTo(post, viewerId)`. O `GetPostUseCase` e o loader de posts usam essas funções.
- **`getPostById`.** O `GetPostUseCase` recebe `viewerId` (opcional). Rascunho de outro autor, ou pedido sem token, recebe `NotFoundError` com a mesma mensagem de um post que não existe (`NOT_FOUND`), para não revelar que o post existe.
- **`Author.posts`.** Devolve só os publicados, a menos que quem pede seja o próprio autor.
- **Guard opcional.** `OptionalGqlAuthGuard` (`src/auth/guards/optional-gql-auth.guard.ts`) estende o `GqlAuthGuard`. Sem header `Authorization`, a requisição segue como anônima (`req.author` fica `undefined`). Com header, ele precisa trazer um Bearer válido: token inválido continua `UNAUTHENTICATED`. Quem manda um token quer ser reconhecido; tratar token vencido como anônimo esconderia o erro do cliente, que veria a lista sem os próprios rascunhos sem saber por quê. Se o `req.author` já foi preenchido na mesma requisição, o guard não verifica o token de novo.
- **Guard em resolver de campo.** `fieldResolverEnhancers: ['guards']` no `GraphQLModule`, para o `@UseGuards(OptionalGqlAuthGuard)` do `@ResolveField posts` rodar. Sem essa opção, o Nest ignora guards em resolvers de campo.
- **DataLoader.** A chave do loader de posts passou de `authorId` para `{ authorId, viewerId }`, com `cacheKeyFn` `authorId:viewerId`. A função de lote continua com **uma** consulta: `WHERE "authorId" IN (...) AND (published = true OR "authorId" IN (<autores cujos rascunhos o viewer pode ver>))`, e cada chave recebe só os posts visíveis para ela. O teste e2e de lote (no máximo 3 consultas) continua valendo, agora com token.

## Alternativas

- **Ler o Bearer no `context` do GraphQL.** Rejeitada: o `context` roda em toda operação, então um token inválido derrubaria todas, inclusive o `login` de quem tem um token vencido guardado; e um erro lançado no `context` não passa pelo caminho normal de erro de resolver. O guard verifica o token só onde a resposta depende de quem pede.
- **Token inválido vira anônimo.** Rejeitada pelo motivo acima.
- **`FORBIDDEN` para o rascunho de outro autor.** Rejeitada: confirmaria que o post existe.
- **Chave só com `authorId` e filtro no resolver.** Rejeitada: o lote traria rascunhos de todos os autores para descartar em memória, e o cache guardaria uma lista que depende de quem pede sob uma chave que não diz isso.
- **Criar o loader com o viewer no `context`.** Exigiria saber o viewer na criação do `context`, ou seja, ler o token lá (alternativa rejeitada acima). Com o viewer na chave, o loader segue correto mesmo que o mesmo loader receba viewers diferentes.

## Consequências

- **Mudança de contrato:** quem não é o autor deixa de ver rascunhos em `getPostById` (passa a receber `NOT_FOUND`) e em `Author.posts` (a lista vem sem eles).
- Um token inválido só é recusado nas operações e campos que usam o guard: `authors { name }` com token inválido responde; `authors { posts { title } }` recebe `UNAUTHENTICATED` no campo `posts`.
- Com `fieldResolverEnhancers: ['guards']`, um guard declarado num resolver de campo roda uma vez por objeto pai. O `OptionalGqlAuthGuard` evita verificar o token mais de uma vez pela mesma requisição.
- Na subscription (WebSocket) não há `req`: o pedido é anônimo e o `Author.posts` mostra só publicados.
