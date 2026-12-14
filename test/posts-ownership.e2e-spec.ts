import { INestApplication } from '@nestjs/common'
import { execSync } from 'node:child_process'
import request from 'supertest'
import { createQueryCounter } from './helpers/query-counter'
import { createTestApp } from './helpers/create-test-app'
import { createAuthorAndLogin } from './helpers/auth'

describe('publishPost and unpublishPost (e2e)', () => {
  let app: INestApplication
  const counter = createQueryCounter()
  const { prisma } = counter
  let ana: { id: string; accessToken: string }
  let bia: { id: string; accessToken: string }
  let postId: string

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    app = await createTestApp(counter)
  })

  beforeEach(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
    ana = await createAuthorAndLogin(app, 'ana@a.com')
    bia = await createAuthorAndLogin(app, 'bia@a.com')
    const post = await prisma.post.create({
      data: {
        title: 'Post da Ana',
        slug: 'post-da-ana',
        content: 'Conteúdo',
        author: { connect: { id: ana.id } },
      },
    })
    postId = post.id
  })

  afterAll(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
    await app.close()
    await prisma.$disconnect()
  })

  function mutate(mutation: string, accessToken?: string) {
    const req = request(app.getHttpServer()).post('/graphql')
    if (accessToken) {
      req.set('Authorization', `Bearer ${accessToken}`)
    }
    return req.send({
      query: `mutation ($id: String!) { ${mutation}(id: $id) { published } }`,
      variables: { id: postId },
    })
  }

  test('should let the author publish and unpublish the post', async () => {
    const published = await mutate('publishPost', ana.accessToken)
    expect(published.body.errors).toBeUndefined()
    expect(published.body.data.publishPost.published).toBe(true)

    const unpublished = await mutate('unpublishPost', ana.accessToken)
    expect(unpublished.body.errors).toBeUndefined()
    expect(unpublished.body.data.unpublishPost.published).toBe(false)
  })

  test.each(['publishPost', 'unpublishPost'])(
    'should refuse %s by another author with FORBIDDEN',
    async mutation => {
      const response = await mutate(mutation, bia.accessToken)

      expect(response.body.data).toBeNull()
      expect(response.body.errors[0].extensions.code).toBe('FORBIDDEN')
    },
  )

  test.each(['publishPost', 'unpublishPost'])(
    'should refuse %s without a token',
    async mutation => {
      const response = await mutate(mutation)

      expect(response.body.errors[0].extensions.code).toBe('UNAUTHENTICATED')
    },
  )
})
