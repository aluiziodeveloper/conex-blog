import { INestApplication } from '@nestjs/common'
import { execSync } from 'node:child_process'
import request from 'supertest'
import { createQueryCounter } from './helpers/query-counter'
import { createTestApp } from './helpers/create-test-app'

describe('error codes (e2e)', () => {
  let app: INestApplication
  const counter = createQueryCounter()
  const { prisma } = counter
  const missingId = '796c5a25-1d3b-4228-9a75-06f416c6e218'

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    app = await createTestApp(counter)
  })

  beforeEach(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
  })

  afterAll(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
    await app.close()
    await prisma.$disconnect()
  })

  function graphql(query: string, variables?: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post('/graphql')
      .send({ query, variables })
  }

  test('should return NOT_FOUND for an author that does not exist', async () => {
    const response = await graphql(
      `
        query ($id: String!) {
          getAuthorById(id: $id) {
            name
          }
        }
      `,
      { id: missingId },
    )

    expect(response.body.errors).toEqual([
      {
        message: `Author not found using ID ${missingId}`,
        locations: expect.any(Array),
        path: ['getAuthorById'],
        extensions: { code: 'NOT_FOUND' },
      },
    ])
  })

  test('should return CONFLICT for a duplicated email', async () => {
    const createAuthor = `mutation ($data: CreateAuthorInput!) {
      createAuthor(data: $data) { id }
    }`
    const variables = {
      data: { name: 'Ana', email: 'ana@a.com', password: '12345678' },
    }
    await graphql(createAuthor, variables)

    const response = await graphql(createAuthor, variables)

    expect(response.body.errors[0].message).toBe(
      'Email address used by other author',
    )
    expect(response.body.errors[0].extensions).toEqual({ code: 'CONFLICT' })
  })

  test('should return UNAUTHENTICATED for invalid credentials', async () => {
    const response = await graphql(`
      mutation {
        login(email: "nobody@a.com", password: "12345678") {
          accessToken
        }
      }
    `)

    expect(response.body.errors[0].extensions).toEqual({
      code: 'UNAUTHENTICATED',
    })
  })

  test('should return data and errors together in a partial response', async () => {
    const response = await graphql(
      `
        query ($id: String!) {
          hello
          getAuthorById(id: $id) {
            name
          }
        }
      `,
      { id: missingId },
    )

    console.log(JSON.stringify(response.body, null, 2))
    expect(response.body.data).toEqual({
      hello: 'Olá Dev!',
      getAuthorById: null,
    })
    expect(response.body.errors[0].extensions.code).toBe('NOT_FOUND')
  })
})
