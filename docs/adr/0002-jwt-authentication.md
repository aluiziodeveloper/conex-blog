# 0002. Autenticação com JWT e senha com `scrypt`

- **Status:** aceita
- **Data:** 2026-12-13
- **Aulas:** 13-05 e 13-06

## Contexto

Até o módulo 12, qualquer cliente criava posts em nome de qualquer autor (o `authorId` vinha no input) e publicava qualquer post. As regras RN03 (só um autor autenticado cria posts, em nome dele) e RN04 (só o autor publica ou despublica o próprio post) pedem identificar quem faz a requisição.

## Decisão

- **Senha:** coluna `Author.password` com default `''`. A senha é guardada como `salt:hash` (salt aleatório de 16 bytes e chave de 64 bytes do `scrypt` do `node:crypto`, comparação com `timingSafeEqual`), no `HashProvider`. Senha vazia nunca autentica, então os autores criados antes da migração não conseguem logar até receberem senha.
- **Login:** mutation `login(email, password): AuthPayload { accessToken }`. O `LoginUseCase` lê as credenciais por um método explícito do repositório (`findCredentialsByEmail`) e assina um JWT com `{ sub, email }` usando `@nestjs/jwt`. Segredo em `JWT_SECRET` (obrigatório) e expiração em `JWT_EXPIRES_IN` (padrão `1d`). E-mail inexistente e senha errada dão o mesmo erro, `InvalidCredentialsError`.
- **Guard:** `GqlAuthGuard` lê `Authorization: Bearer <token>` do `req` que está no contexto do GraphQL (`GqlExecutionContext`), valida o token e grava `req.author`. O decorator `@CurrentAuthor()` entrega esse autor ao resolver.
- **Autorização no caso de uso:** `createPost` usa o id do token como `authorId`; `PublishPostUseCase` e `UnpublishPostUseCase` recebem o id do autor logado e lançam `ForbiddenError` se ele não for o dono.
- O tipo `Author` do GraphQL não tem o campo `password`.

## Alternativas

- **`bcrypt`.** Rejeitada (decisão D06 do planejamento): exige compilar módulo nativo na máquina do aluno; o `scrypt` vem com o Node.
- **Sessão no servidor (cookie).** Rejeitada para este módulo: o JWT não exige armazenamento e é o formato que o cliente manda no header de cada requisição.
- **`@nestjs/authentication`.** A página de autenticação da doc do Nest passou a ensinar esse pacote (1.0.0, de setembro de 2026). Mantivemos `@nestjs/jwt` com guard escrito à mão porque mostra cada peça (assinatura, verificação, contexto) e é o que a especificação do módulo pede.

## Consequências

- Mutations protegidas devolvem `UNAUTHENTICATED` sem token e `FORBIDDEN` para quem não é dono.
- O token não pode ser revogado antes de expirar (não há lista de bloqueio nem refresh token). A expiração curta é a mitigação; refresh token fica como próximo passo.
- Autores antigos precisam de um fluxo para definir senha (não implementado).
