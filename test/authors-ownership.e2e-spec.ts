import { INestApplication } from '@nestjs/common'
import { execSync } from 'node:child_process'
import request from 'supertest'
import { createQueryCounter } from './helpers/query-counter'
import { createTestApp } from './helpers/create-test-app'
import { createAuthorAndLogin } from './helpers/auth'

describe('updateAuthor and deleteAuthor (e2e)', () => {
  let app: INestApplication
  const counter = createQueryCounter()
  const { prisma } = counter
  let ana: { id: string; accessToken: string }
  let bia: { id: string; accessToken: string }

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    app = await createTestApp(counter)
  })

  beforeEach(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
    ana = await createAuthorAndLogin(app, 'ana@a.com')
    bia = await createAuthorAndLogin(app, 'bia@a.com')
  })

  afterAll(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
    await app.close()
    await prisma.$disconnect()
  })

  function graphql(
    query: string,
    variables: Record<string, unknown>,
    accessToken?: string,
  ) {
    const req = request(app.getHttpServer()).post('/graphql')
    if (accessToken) {
      req.set('Authorization', `Bearer ${accessToken}`)
    }
    return req.send({ query, variables })
  }

  function updateAuthor(accessToken?: string) {
    return graphql(
      `
        mutation ($id: String!, $data: UpdateAuthorInput!) {
          updateAuthor(id: $id, data: $data) {
            name
          }
        }
      `,
      { id: ana.id, data: { name: 'Ana Maria' } },
      accessToken,
    )
  }

  function deleteAuthor(accessToken?: string) {
    return graphql(
      `
        mutation ($id: String!) {
          deleteAuthor(id: $id) {
            id
          }
        }
      `,
      { id: ana.id },
      accessToken,
    )
  }

  test('should refuse updateAuthor without a token', async () => {
    const response = await updateAuthor()

    expect(response.body.errors[0].extensions.code).toBe('UNAUTHENTICATED')
    const stored = await prisma.author.findUnique({ where: { id: ana.id } })
    expect(stored.name).toBe('ana@a.com')
  })

  test('should refuse updateAuthor by another author with FORBIDDEN', async () => {
    const response = await updateAuthor(bia.accessToken)

    expect(response.body.data).toBeNull()
    expect(response.body.errors[0].extensions.code).toBe('FORBIDDEN')
    const stored = await prisma.author.findUnique({ where: { id: ana.id } })
    expect(stored.name).toBe('ana@a.com')
  })

  test('should let the author update their own data', async () => {
    const response = await updateAuthor(ana.accessToken)

    expect(response.body.errors).toBeUndefined()
    expect(response.body.data.updateAuthor.name).toBe('Ana Maria')
  })

  test('should refuse deleteAuthor without a token', async () => {
    const response = await deleteAuthor()

    expect(response.body.errors[0].extensions.code).toBe('UNAUTHENTICATED')
    expect(await prisma.author.count()).toBe(2)
  })

  test('should refuse deleteAuthor by another author with FORBIDDEN', async () => {
    const response = await deleteAuthor(bia.accessToken)

    expect(response.body.data).toBeNull()
    expect(response.body.errors[0].extensions.code).toBe('FORBIDDEN')
    expect(await prisma.author.count()).toBe(2)
  })

  test('should let the author delete their own account', async () => {
    const response = await deleteAuthor(ana.accessToken)

    expect(response.body.errors).toBeUndefined()
    expect(response.body.data.deleteAuthor.id).toBe(ana.id)
    expect(await prisma.author.count()).toBe(1)
  })

  test('should refuse deleteAuthor of an author with posts with CONFLICT', async () => {
    await prisma.post.create({
      data: {
        title: 'Post da Ana',
        slug: 'post-da-ana',
        content: 'Conteudo',
        author: { connect: { id: ana.id } },
      },
    })

    const response = await deleteAuthor(ana.accessToken)

    expect(response.body.data).toBeNull()
    expect(response.body.errors[0].extensions.code).toBe('CONFLICT')
    expect(await prisma.author.count()).toBe(2)
    expect(await prisma.post.count()).toBe(1)
  })
})
