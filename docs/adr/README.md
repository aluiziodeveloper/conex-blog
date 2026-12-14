# Architecture Decision Records (ADR)

Cada ADR registra uma decisão de arquitetura do módulo 13: o contexto, a decisão, as alternativas e as consequências. Uma ADR aceita não é editada para mudar de ideia; uma decisão nova vira outra ADR, que marca a antiga como substituída.

| ADR | Decisão | Status | Aula |
|---|---|---|---|
| [0001](0001-dataloader-per-request.md) | Um DataLoader por requisição, criado no `context` do GraphQL | Aceita | 13-03 |
| [0002](0002-jwt-authentication.md) | Autenticação com JWT (`@nestjs/jwt`) e senha com `scrypt` | Aceita | 13-05, 13-06 |
| [0003](0003-error-codes.md) | Erros de domínio viram códigos no `extensions`, num `formatError` central | Aceita | 13-07 |
| [0004](0004-in-memory-pubsub.md) | `PubSub` em memória para a subscription `postPublished` | Aceita, com limite | 13-11 |
| [0005](0005-query-limits.md) | Limite de profundidade (regra própria) e de complexidade (plugin) | Aceita, com limite | 13-12 |
| [0006](0006-draft-visibility-and-optional-guard.md) | Rascunho visível só ao próprio autor (RN07) e guard opcional | Aceita | Correção posterior |
