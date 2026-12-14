import { INestApplication } from '@nestjs/common'
import { execSync } from 'node:child_process'
import request from 'supertest'
import { AuthorDataBuilder } from '@/authors/helpers/author-data-builder'
import { PostsDataBuilder } from '@/posts/helpers/posts-data-builder'
import { createQueryCounter } from './helpers/query-counter'
import { createTestApp } from './helpers/create-test-app'

describe('enum and union (e2e)', () => {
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

  function graphql(query: string) {
    return request(app.getHttpServer()).post('/graphql').send({ query })
  }

  test('should sort the authors with the SortDirection enum', async () => {
    for (const name of ['Bia', 'Ana', 'Caio']) {
      await prisma.author.create({ data: AuthorDataBuilder({ name }) })
    }

    const response = await graphql(`
      query {
        authors(sort: "name", sortDir: desc) {
          items {
            name
          }
        }
      }
    `)

    expect(response.body.errors).toBeUndefined()
    expect(response.body.data.authors.items).toEqual([
      { name: 'Caio' },
      { name: 'Bia' },
      { name: 'Ana' },
    ])
  })

  test('should refuse a sort direction outside the enum', async () => {
    const response = await graphql(`
      query {
        authors(sortDir: up) {
          items {
            name
          }
        }
      }
    `)

    expect(response.body.errors[0].message).toBe(
      'Value "up" does not exist in "SortDirection" enum.',
    )
  })

  test('should search authors and published posts with a union', async () => {
    const ana = await prisma.author.create({
      data: AuthorDataBuilder({ name: 'Ana GraphQL', email: 'ana@a.com' }),
    })
    await prisma.author.create({
      data: AuthorDataBuilder({ name: 'Bia', email: 'bia@a.com' }),
    })
    await prisma.post.create({
      data: {
        ...PostsDataBuilder({ title: 'GraphQL na prática', published: true }),
        author: { connect: { id: ana.id } },
      },
    })
    await prisma.post.create({
      data: {
        ...PostsDataBuilder({ title: 'Rascunho de GraphQL', published: false }),
        author: { connect: { id: ana.id } },
      },
    })

    const response = await graphql(`
      query {
        search(term: "graphql") {
          __typename
          ... on Author {
            name
          }
          ... on Post {
            title
          }
        }
      }
    `)

    expect(response.body.errors).toBeUndefined()
    expect(response.body.data.search).toEqual([
      { __typename: 'Author', name: 'Ana GraphQL' },
      { __typename: 'Post', title: 'GraphQL na prática' },
    ])
  })
})
