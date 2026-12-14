import { buildSchema, parse, validate } from 'graphql'
import { depthLimit } from './depth-limit.rule'

const schema = buildSchema(`
  type Author { name: String, posts: [Post] }
  type Post { title: String, author: Author }
  type Query { authors: [Author] }
`)

function errorsOf(query: string, maxDepth: number) {
  return validate(schema, parse(query), [depthLimit(maxDepth)]).map(
    error => error.message,
  )
}

describe('depthLimit', () => {
  test('should accept a query within the limit', () => {
    expect(errorsOf('{ authors { posts { title } } }', 3)).toEqual([])
  })

  test('should refuse a query deeper than the limit', () => {
    expect(errorsOf('{ authors { posts { author { name } } } }', 3)).toEqual([
      "'anonymous' exceeds the maximum query depth of 3 (depth 4).",
    ])
  })

  test('should count the fields inside fragments', () => {
    const query = `
      query Deep { authors { ...AuthorPosts } }
      fragment AuthorPosts on Author { posts { author { name } } }
    `
    expect(errorsOf(query, 3)).toEqual([
      "'Deep' exceeds the maximum query depth of 3 (depth 4).",
    ])
  })

  test('should count the fields inside inline fragments', () => {
    const query = '{ authors { ... on Author { posts { author { name } } } } }'
    expect(errorsOf(query, 3)).toHaveLength(1)
  })

  test('should ignore introspection fields', () => {
    const query =
      '{ __schema { types { fields { type { ofType { name } } } } } }'
    expect(errorsOf(query, 3)).toEqual([])
  })
})
