import { INestApplication } from '@nestjs/common'
import { execSync } from 'node:child_process'
import request from 'supertest'
import { createQueryCounter } from './helpers/query-counter'
import { createTestApp } from './helpers/create-test-app'

describe('login (e2e)', () => {
  let app: INestApplication
  const counter = createQueryCounter()
  const { prisma } = counter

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

  function createAuthor(password: string) {
    return graphql(
      `
        mutation ($data: CreateAuthorInput!) {
          createAuthor(data: $data) {
            id
            email
          }
        }
      `,
      { data: { name: 'Ana', email: 'ana@a.com', password } },
    )
  }

  function login(email: string, password: string) {
    return graphql(
      `
        mutation ($email: String!, $password: String!) {
          login(email: $email, password: $password) {
            accessToken
          }
        }
      `,
      { email, password },
    )
  }

  test('should return an access token with valid credentials', async () => {
    const created = await createAuthor('12345678')
    expect(created.body.errors).toBeUndefined()

    const response = await login('ana@a.com', '12345678')

    expect(response.body.errors).toBeUndefined()
    expect(response.body.data.login.accessToken).toMatch(
      /^[\w-]+\.[\w-]+\.[\w-]+$/,
    )
  })

  test('should refuse a wrong password', async () => {
    await createAuthor('12345678')

    const response = await login('ana@a.com', '87654321')

    expect(response.body.data).toBeNull()
    expect(response.body.errors[0].message).toBe('Invalid credentials')
  })

  test('should store the password as a hash', async () => {
    await createAuthor('12345678')

    const author = await prisma.author.findUnique({
      where: { email: 'ana@a.com' },
    })
    expect(author.password).not.toBe('12345678')
    expect(author.password).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/)
  })

  test('should refuse a password shorter than 8 characters', async () => {
    const response = await createAuthor('1234567')

    expect(response.body.errors[0].message).toBe(
      'Unprocessable Entity Exception',
    )
    expect(response.body.errors[0].extensions.code).toBe('BAD_USER_INPUT')
    expect(response.body.errors[0].extensions.originalError.message).toEqual([
      'password must be longer than or equal to 8 characters',
    ])
  })

  test('should not expose the password in the Author type', async () => {
    const response = await graphql(`
      query {
        authors {
          items {
            password
          }
        }
      }
    `)

    expect(response.body.errors[0].message).toBe(
      'Cannot query field "password" on type "Author".',
    )
  })
})
