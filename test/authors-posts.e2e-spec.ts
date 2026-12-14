import { INestApplication } from '@nestjs/common'
import { execSync } from 'node:child_process'
import request from 'supertest'
import { AuthorDataBuilder } from '@/authors/helpers/author-data-builder'
import { PostsDataBuilder } from '@/posts/helpers/posts-data-builder'
import { createQueryCounter } from './helpers/query-counter'
import { createTestApp } from './helpers/create-test-app'

describe('Author.posts (e2e)', () => {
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

  async function createAuthorsWithPosts() {
    for (let i = 0; i < 3; i++) {
      const author = await prisma.author.create({
        data: AuthorDataBuilder({ name: `Author ${i}`, email: `a${i}@a.com` }),
      })
      for (let j = 0; j < 2; j++) {
        await prisma.post.create({
          data: {
            ...PostsDataBuilder({
              title: `Post ${i}.${j}`,
              published: true,
            }),
            author: { connect: { id: author.id } },
          },
        })
      }
    }
  }

  function queryAuthorsWithPosts() {
    return request(app.getHttpServer())
      .post('/graphql')
      .send({
        query: `query {
          authors(sort: "name", sortDir: asc) {
            items { name posts { title } }
          }
        }`,
      })
  }

  test('should return the posts of each author', async () => {
    await createAuthorsWithPosts()

    counter.reset()
    const response = await queryAuthorsWithPosts()

    console.log(
      `SQL queries: ${counter.queries.length}\n${counter.queries.join('\n')}`,
    )
    expect(response.body.errors).toBeUndefined()
    expect(response.status).toBe(200)
    const items = response.body.data.authors.items
    expect(items).toHaveLength(3)
    items.forEach((author: any, i: number) => {
      expect(author.name).toBe(`Author ${i}`)
      expect(author.posts.map((post: any) => post.title).sort()).toEqual([
        `Post ${i}.0`,
        `Post ${i}.1`,
      ])
    })
  })

  test('should load the posts of all authors in a single batch', async () => {
    await createAuthorsWithPosts()

    counter.reset()
    const response = await queryAuthorsWithPosts()

    expect(response.body.errors).toBeUndefined()
    expect(counter.queries.length).toBeLessThanOrEqual(3)
  })
})
