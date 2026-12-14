# Conex Blog: API GraphQL com NestJS

API de um blog com autores e posts, feita no curso GraphQL com NestJS. Stack: Node.js 24, pnpm 10, NestJS 12, `@nestjs/graphql` e `@nestjs/apollo` 14 (Apollo Server 5), graphql 16, Prisma 7 com `@prisma/adapter-pg` e Postgres 18 no Docker.

## Como rodar

1. Instale as dependências:

   ```bash
   pnpm install
   ```

2. Crie o `.env` a partir do exemplo e troque o `JWT_SECRET` por um valor aleatório (por exemplo, `openssl rand -hex 32`):

   ```bash
   cp .env.example .env
   ```

3. Suba o Postgres:

   ```bash
   docker compose up -d
   ```

4. Aplique as migrações e gere o Prisma Client (no Prisma 7, o `migrate dev` não roda o `generate` sozinho):

   ```bash
   pnpm exec prisma migrate dev
   pnpm exec prisma generate
   ```

5. Suba a API em modo de desenvolvimento:

   ```bash
   pnpm start:dev
   ```

   O GraphiQL fica em http://localhost:3000/graphql. As subscriptions usam WebSocket no mesmo endereço (`ws://localhost:3000/graphql`), com o protocolo do `graphql-ws`.

## Testes

Os testes de integração e e2e usam o banco `conexblog_test`, configurado no `.env.test` (fora do git):

```bash
docker compose exec db createdb -U postgres conexblog_test
printf 'DATABASE_URL="postgresql://postgres:docker@localhost:5432/conexblog_test"\nJWT_SECRET="test-secret"\nJWT_EXPIRES_IN="1h"\n' > .env.test
pnpm prisma:migratetest
```

| Comando | O que roda |
|---|---|
| `pnpm test` | Testes unitários (`*.spec.ts`) |
| `pnpm test:int` | Testes de integração com o banco (`*.int-spec.ts`) |
| `pnpm test:e2e` | Testes e2e: a app inteira, com Supertest e WebSocket (`test/*.e2e-spec.ts`) |
| `pnpm lint` | oxlint com checagem de tipos |
| `pnpm format:check` | Prettier |
| `pnpm exec tsc --noEmit` | Checagem de tipos (o Jest só transpila) |
| `pnpm build` | Build de produção |

Contagens de testes:

| Suíte | Tag `aula-13-13` (arquivos / testes) | `main`, depois das correções posteriores (arquivos / testes) |
|---|---|---|
| Unitários | 7 / 24 | 9 / 32 |
| Integração | 12 / 56 | 13 / 65 |
| e2e | 8 / 27 | 11 / 45 |
| **Total** | **27 / 107** | **33 / 142** |

## Módulo 13: GraphQL na prática, cenários avançados

Cada aula prática tem uma tag (`git checkout aula-13-NN`).

| Tag | O que entra |
|---|---|
| `aula-13-02` | `Author.posts` com `@ResolveField` e a medição do N+1 (contador de SQL nos testes e2e) |
| `aula-13-03` | DataLoader por requisição no `context`: 3 consultas em vez de 2 + N |
| `aula-13-05` | Senha com `scrypt` (`salt:hash`), mutation `login` e JWT |
| `aula-13-06` | `GqlAuthGuard`, `@CurrentAuthor()` e `createPost` só para autor autenticado (RN03) |
| `aula-13-07` | Códigos de erro no `extensions` (`NOT_FOUND`, `CONFLICT`, `BAD_USER_INPUT`, `UNAUTHENTICATED`, `FORBIDDEN`) e resposta parcial |
| `aula-13-08` | Só o autor publica ou despublica o post (RN04) |
| `aula-13-09` | Enum `SortDirection` e union `SearchResult` na query `search` |
| `aula-13-11` | Subscription `postPublished` com `graphql-ws` e `PubSub` (RN05) |
| `aula-13-12` | Limite de profundidade (5) e de complexidade (100) (RN06) |
| `aula-13-13` | ADRs, glossário e este README |

### Correções posteriores (no `main`, sem tag)

- `updateAuthor` e `deleteAuthor` exigem token, e só o próprio autor altera ou apaga a conta (`FORBIDDEN` para outro autor).
- RN07: um rascunho só é visível ao próprio autor. `getPostById` devolve `NOT_FOUND` para um rascunho de outro autor (ou sem token), e `Author.posts` lista só os publicados, a menos que quem pede seja o autor. Ver a [ADR 0006](docs/adr/0006-draft-visibility-and-optional-guard.md).
- `publishPost` notifica `postPublished` só quando o post passa de rascunho a publicado.
- `Post.author` com DataLoader por requisição (`authorsLoader`).

Exemplos de operações:

```graphql
mutation {
  login(email: "ana@a.com", password: "12345678") {
    accessToken
  }
}

# Header: Authorization: Bearer <accessToken>
mutation {
  createPost(data: { title: "Meu post", content: "Conteúdo" }) {
    id
    slug
  }
}

# Header: Authorization: Bearer <accessToken> (só o próprio autor)
mutation {
  updateAuthor(id: "<id do autor do token>", data: { name: "Ana Maria" }) {
    name
  }
}

query {
  search(term: "graphql") {
    __typename
    ... on Author { name }
    ... on Post { title }
  }
}

subscription {
  postPublished(authorId: "<id do autor>") {
    title
    author { name }
  }
}
```

Decisões e limites conhecidos: [docs/adr](docs/adr/README.md). Termos: [docs/glossary.md](docs/glossary.md).
