import { INestApplication } from '@nestjs/common'
import { execSync } from 'node:child_process'
import request from 'supertest'
import { AuthorDataBuilder } from '@/authors/helpers/author-data-builder'
import { PostsDataBuilder } from '@/posts/helpers/posts-data-builder'
import { createQueryCounter } from './helpers/query-counter'
import { createTestApp } from './helpers/create-test-app'

describe('Post.author (e2e)', () => {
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

  async function createPostsOfThreeAuthors() {
    for (let i = 0; i < 3; i++) {
      const author = await prisma.author.create({
        data: AuthorDataBuilder({ name: `Author ${i}`, email: `a${i}@a.com` }),
      })
      for (let j = 0; j < 2; j++) {
        await prisma.post.create({
          data: {
            ...PostsDataBuilder({
              title: `GraphQL ${i}.${j}`,
              published: true,
            }),
            author: { connect: { id: author.id } },
          },
        })
      }
    }
  }

  function searchPostsWithAuthor() {
    return request(app.getHttpServer())
      .post('/graphql')
      .send({
        query: `
          query {
            search(term: "graphql") {
              ... on Post {
                title
                author {
                  name
                }
              }
            }
          }
        `,
      })
  }

  test('should resolve the author of each post', async () => {
    await createPostsOfThreeAuthors()

    const response = await searchPostsWithAuthor()

    expect(response.body.errors).toBeUndefined()
    const posts = response.body.data.search
    expect(posts).toHaveLength(6)
    posts.forEach((post: { title: string; author: { name: string } }) => {
      const i = post.title.split(' ')[1].split('.')[0]
      expect(post.author.name).toBe(`Author ${i}`)
    })
  })

  test('should load the authors of all posts in a single batch, once each', async () => {
    await createPostsOfThreeAuthors()

    counter.reset()
    const response = await searchPostsWithAuthor()

    expect(response.body.errors).toBeUndefined()
    // 1 COUNT and 1 SELECT of authors (search), 1 SELECT of posts,
    // and 1 SELECT of the authors of the 6 posts.
    expect(counter.queries).toHaveLength(4)
    const authorsOfPosts = counter.queries.filter(query =>
      query.includes('"public"."Author"."id" IN ('),
    )
    expect(authorsOfPosts).toHaveLength(1)
    // 3 distinct authors: each id goes to the database once.
    expect(authorsOfPosts[0]).toContain('IN ($1,$2,$3)')
  })
})
