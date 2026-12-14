# 0004. `PubSub` em memória para a subscription `postPublished`

- **Status:** aceita, com limite conhecido
- **Data:** 2026-12-13
- **Aula:** 13-11

## Contexto

A RN05 pede que a publicação de um post seja notificada a quem assina `postPublished`. O `@nestjs/graphql` transporta subscriptions por WebSocket com o protocolo do `graphql-ws`. O resolver de uma subscription devolve um iterador assíncrono, e alguém precisa entregar os eventos a esse iterador: o `PubSub`.

## Decisão

- `subscriptions: { 'graphql-ws': true }` no `GraphQLModule`.
- `PubSub` do `graphql-subscriptions` 3, em memória, como provider `'PUB_SUB'` do `PostsModule`.
- O `PublishPostUseCase` publica `{ postPublished: post }` no evento `postPublished` depois de gravar. A assinatura `postPublished(authorId: String): Post` usa `asyncIterableIterator` e um `filter` que entrega só os posts do autor pedido, quando há `authorId`.

## Alternativas

- **`PubSub` com armazenamento externo (Redis e outros).** Necessário em produção com mais de uma instância. Fica fora do módulo para não acrescentar infraestrutura; a troca é local, porque o caso de uso depende da interface `PubSubEngine`, não da classe em memória.
- **Polling pelo cliente.** Rejeitada: o módulo ensina subscriptions.

## Consequências

- Funciona com **uma** instância da API. O README do `graphql-subscriptions` diz que a implementação padrão "is intended for demo purposes" e "only works if you have a single instance of your server"; a doc do Nest recomenda um `PubSub` com armazenamento externo em produção. Com duas instâncias, quem assina numa não recebe o que foi publicado na outra.
- Eventos não ficam guardados: quem não estava conectado no momento da publicação não recebe depois.
- A assinatura não exige autenticação (os posts publicados são públicos). Autenticar no WebSocket (`onConnect` com `connectionParams`) fica como próximo passo.
