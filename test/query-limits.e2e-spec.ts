import { INestApplication } from '@nestjs/common'
import { execSync } from 'node:child_process'
import request from 'supertest'
import { getIntrospectionQuery } from 'graphql'
import { createQueryCounter } from './helpers/query-counter'
import { createTestApp } from './helpers/create-test-app'

describe('query limits (e2e)', () => {
  let app: INestApplication
  const counter = createQueryCounter()

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    app = await createTestApp(counter)
  })

  afterAll(async () => {
    await app.close()
    await counter.prisma.$disconnect()
  })

  function graphql(query: string) {
    return request(app.getHttpServer()).post('/graphql').send({ query })
  }

  test('should refuse a query deeper than 5 before running it', async () => {
    counter.reset()

    const response = await graphql(`
      query Nested {
        authors {
          items {
            posts {
              author {
                posts {
                  author {
                    posts {
                      title
                    }
                  }
                }
              }
            }
          }
        }
      }
    `)

    console.log(response.status, JSON.stringify(response.body, null, 2))
    expect(response.body.data).toBeUndefined()
    expect(response.body.errors).toEqual([
      expect.objectContaining({
        message: "'Nested' exceeds the maximum query depth of 5 (depth 8).",
        extensions: { code: 'GRAPHQL_VALIDATION_FAILED' },
      }),
    ])
    expect(counter.queries).toHaveLength(0)
  })

  test('should refuse a query above the maximum complexity', async () => {
    counter.reset()

    const response = await graphql(`
      query Expensive {
        authors(perPage: 50) {
          items {
            name
            email
            posts {
              title
            }
          }
        }
      }
    `)

    console.log(response.status, JSON.stringify(response.body, null, 2))
    expect(response.body.errors[0].message).toBe(
      'Query is too complex: 251. Maximum allowed complexity: 100.',
    )
    expect(response.body.errors[0].extensions.code).toBe('QUERY_TOO_COMPLEX')
    expect(counter.queries).toHaveLength(0)
  })

  test('should run a normal query', async () => {
    const response = await graphql(`
      query {
        authors {
          items {
            name
            posts {
              title
            }
          }
        }
      }
    `)

    expect(response.body.errors).toBeUndefined()
    expect(response.body.data.authors.items).toEqual(expect.any(Array))
  })

  test('should accept the introspection query used by GraphiQL', async () => {
    const response = await graphql(getIntrospectionQuery())

    expect(response.body.errors).toBeUndefined()
    expect(response.body.data.__schema.queryType).toMatchObject({
      name: 'Query',
    })
  })
})
