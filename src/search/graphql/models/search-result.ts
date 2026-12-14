import { createUnionType } from '@nestjs/graphql'
import { Author } from '@/authors/graphql/models/author'
import { Post } from '@/posts/graphql/models/post'

export const SearchResult = createUnionType({
  name: 'SearchResult',
  description: 'An author or a published post found by the global search.',
  types: () => [Author, Post] as const,
  resolveType(value) {
    if ('email' in value) {
      return Author
    }
    if ('title' in value) {
      return Post
    }
    return null
  },
})
