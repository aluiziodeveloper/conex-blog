import { INestApplication } from '@nestjs/common'
import { execSync } from 'node:child_process'
import request from 'supertest'
import { createQueryCounter } from './helpers/query-counter'
import { createTestApp } from './helpers/create-test-app'
import { createAuthorAndLogin } from './helpers/auth'

describe('draft visibility, RN07 (e2e)', () => {
  let app: INestApplication
  const counter = createQueryCounter()
  const { prisma } = counter
  let ana: { id: string; accessToken: string }
  let bia: { id: string; accessToken: string }
  let draftId: string
  let publishedId: string

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    app = await createTestApp(counter)
  })

  beforeEach(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
    ana = await createAuthorAndLogin(app, 'ana@a.com')
    bia = await createAuthorAndLogin(app, 'bia@a.com')
    const published = await prisma.post.create({
      data: {
        title: 'Post publicado',
        slug: 'post-publicado',
        content: 'Conteúdo',
        published: true,
        author: { connect: { id: ana.id } },
      },
    })
    const draft = await prisma.post.create({
      data: {
        title: 'Rascunho da Ana',
        slug: 'rascunho-da-ana',
        content: 'Conteúdo',
        published: false,
        author: { connect: { id: ana.id } },
      },
    })
    await prisma.post.create({
      data: {
        title: 'Rascunho da Bia',
        slug: 'rascunho-da-bia',
        content: 'Conteúdo',
        published: false,
        author: { connect: { id: bia.id } },
      },
    })
    publishedId = published.id
    draftId = draft.id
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

  function getPostById(id: string, accessToken?: string) {
    return graphql(
      `
        query ($id: String!) {
          getPostById(id: $id) {
            title
          }
        }
      `,
      { id },
      accessToken,
    )
  }

  function postsOfAna(accessToken?: string) {
    return graphql(
      `
        query ($id: String!) {
          getAuthorById(id: $id) {
            posts {
              title
            }
          }
        }
      `,
      { id: ana.id },
      accessToken,
    )
  }

  function titles(response: request.Response) {
    return response.body.data.getAuthorById.posts
      .map((post: { title: string }) => post.title)
      .sort()
  }

  describe('getPostById', () => {
    test('should return the draft to its author', async () => {
      const response = await getPostById(draftId, ana.accessToken)

      expect(response.body.errors).toBeUndefined()
      expect(response.body.data.getPostById.title).toBe('Rascunho da Ana')
    })

    test('should hide the draft from another author with NOT_FOUND', async () => {
      const response = await getPostById(draftId, bia.accessToken)

      expect(response.body.data).toBeNull()
      expect(response.body.errors[0].message).toBe(
        `Post not found using ID ${draftId}`,
      )
      expect(response.body.errors[0].extensions.code).toBe('NOT_FOUND')
    })

    test('should hide the draft from an anonymous request with NOT_FOUND', async () => {
      const response = await getPostById(draftId)

      expect(response.body.data).toBeNull()
      expect(response.body.errors[0].extensions.code).toBe('NOT_FOUND')
    })

    test('should return a published post to an anonymous request', async () => {
      const response = await getPostById(publishedId)

      expect(response.body.errors).toBeUndefined()
      expect(response.body.data.getPostById.title).toBe('Post publicado')
    })

    test('should refuse an invalid token with UNAUTHENTICATED', async () => {
      const response = await getPostById(publishedId, 'invalid.token.value')

      expect(response.body.errors[0].extensions.code).toBe('UNAUTHENTICATED')
    })
  })

  describe('Author.posts', () => {
    test('should list the drafts to their author', async () => {
      const response = await postsOfAna(ana.accessToken)

      expect(response.body.errors).toBeUndefined()
      expect(titles(response)).toEqual(['Post publicado', 'Rascunho da Ana'])
    })

    test('should list only published posts to another author', async () => {
      const response = await postsOfAna(bia.accessToken)

      expect(response.body.errors).toBeUndefined()
      expect(titles(response)).toEqual(['Post publicado'])
    })

    test('should list only published posts to an anonymous request', async () => {
      const response = await postsOfAna()

      expect(response.body.errors).toBeUndefined()
      expect(titles(response)).toEqual(['Post publicado'])
    })

    test('should refuse an invalid token with UNAUTHENTICATED', async () => {
      const response = await postsOfAna('invalid.token.value')

      expect(response.body.errors[0].extensions.code).toBe('UNAUTHENTICATED')
    })

    test('should keep a single batch and show only the drafts of the viewer', async () => {
      counter.reset()
      const response = await graphql(
        `
          query {
            authors(sort: "name", sortDir: asc) {
              items {
                name
                posts {
                  title
                }
              }
            }
          }
        `,
        {},
        ana.accessToken,
      )

      expect(response.body.errors).toBeUndefined()
      expect(response.body.data.authors.items).toEqual([
        {
          name: 'ana@a.com',
          posts: [{ title: 'Post publicado' }, { title: 'Rascunho da Ana' }],
        },
        { name: 'bia@a.com', posts: [] },
      ])
      expect(counter.queries.length).toBeLessThanOrEqual(3)
    })
  })
})
