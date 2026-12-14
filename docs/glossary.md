# Glossário do módulo 13

Termos na ordem em que aparecem no módulo. Entre parênteses, a aula em que o termo entra no código.

- **Resolver de campo (field resolver)** (13-02): função que calcula um campo de um tipo a partir do objeto pai. No Nest, `@ResolveField()` com `@Parent()`. Exemplo: `Author.posts` recebe o autor e busca os posts dele.
- **N+1** (13-02): padrão de acesso em que 1 consulta traz N itens e cada item dispara mais 1 consulta. No projeto: 1 consulta de autores + 1 de posts para cada autor.
- **DataLoader** (13-03): utilitário que junta as chamadas `load(chave)` feitas na mesma volta do event loop numa só chamada de lote e guarda o resultado em cache durante a requisição. A função de lote devolve os valores na mesma ordem e na mesma quantidade das chaves.
- **Contexto (context)** (13-03): objeto criado a cada operação GraphQL e entregue a todos os resolvers daquela operação. No projeto ele leva o `req` (com o token e, depois do guard, o autor) e o `postsLoader`.
- **JWT (JSON Web Token)** (13-05): token assinado que carrega declarações (`sub`, `email`, `exp`). O servidor confere a assinatura sem consultar armazenamento.
- **Hash de senha com salt** (13-05): a senha não é guardada; guarda-se `salt:hash`, em que o salt é aleatório por senha e o hash vem do `scrypt`.
- **Guard** (13-06): classe do Nest que decide se uma requisição chega ao handler (`canActivate`). O `GqlAuthGuard` lê o token do `req` no contexto GraphQL.
- **Guard opcional** (correção posterior): guard que deixa passar a requisição sem token como anônima, mas recusa um token inválido. O `OptionalGqlAuthGuard` serve às operações abertas a todos cuja resposta depende de quem pede, como os rascunhos da RN07.
- **Autenticação e autorização** (13-06, 13-08): autenticação responde "quem é você" (token válido); autorização responde "você pode fazer isto" (ser o dono do post).
- **Código de erro (`extensions.code`)** (13-07): identificador estável do tipo de erro na resposta GraphQL, como `NOT_FOUND` ou `FORBIDDEN`. O cliente decide pelo código, não pela mensagem.
- **Resposta parcial** (13-07): resposta com `data` e `errors` juntos. O erro de um campo anulável vira `null` naquele campo; num campo não anulável, o `null` sobe até o pai anulável mais próximo.
- **Enum** (13-09): tipo com um conjunto fechado de valores, como `SortDirection { asc desc }`. Na query, o valor vai sem aspas.
- **Union** (13-09): tipo que pode ser um entre vários tipos objeto, como `SearchResult = Author | Post`. O cliente escolhe os campos de cada tipo com fragments (`... on Author { name }`) e pode pedir `__typename`. O servidor decide o tipo com `resolveType`.
- **Subscription** (13-11): operação GraphQL de longa duração em que o servidor envia um resultado a cada evento. No projeto, por WebSocket com o protocolo do `graphql-ws`.
- **PubSub** (13-11): mecanismo de publicar e assinar eventos que liga quem produz o evento (o caso de uso que publica o post) a quem o entrega (o resolver da subscription). O `PubSub` em memória só funciona com uma instância da API.
- **Profundidade (depth)** (13-12): o maior número de níveis de campos aninhados numa operação. `authors { items { name } }` tem profundidade 3.
- **Complexidade (complexity)** (13-12): custo estimado de uma operação, somando o custo de cada campo e multiplicando o custo dos filhos pelo tamanho das listas quando configurado. Calculado antes de executar.
- **ADR (Architecture Decision Record)** (13-13): documento curto que registra uma decisão de arquitetura, o contexto, as alternativas e as consequências.
