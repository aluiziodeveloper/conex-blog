import { INestApplication } from '@nestjs/common'
import { execSync } from 'node:child_process'
import request from 'supertest'
import { createQueryCounter } from './helpers/query-counter'
import { createTestApp } from './helpers/create-test-app'
import { createAuthorAndLogin } from './helpers/auth'

describe('createPost (e2e)', () => {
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

  const createPost = `mutation ($data: CreatePostInput!) {
    createPost(data: $data) { title published author { email } }
  }`
  const variables = { data: { title: 'Meu post', content: 'Conteúdo' } }

  test('should refuse to create a post without a token', async () => {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: createPost, variables })

    expect(response.body.data).toBeNull()
    expect(response.body.errors[0].extensions.code).toBe('UNAUTHENTICATED')
    expect(await prisma.post.count()).toBe(0)
  })

  test('should create a post of the logged author', async () => {
    const { accessToken } = await createAuthorAndLogin(app, 'ana@a.com')

    const response = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ query: createPost, variables })

    expect(response.body.errors).toBeUndefined()
    expect(response.body.data.createPost).toEqual({
      title: 'Meu post',
      published: false,
      author: { email: 'ana@a.com' },
    })
  })
})
