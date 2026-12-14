import DataLoader from 'dataloader'
import { Post } from '../graphql/models/post'
import { PostsPrismaRepository } from '../repositories/posts-prisma.repository'
import { canSeeDraftsOf, isPostVisibleTo } from '../rules/post-visibility'

// The viewer is part of the key: the list of an author depends on who asks
// (RN07), so the cache never hands one viewer a list filtered for another.
export type PostsLoaderKey = {
  authorId: string
  viewerId?: string
}

export type PostsLoader = DataLoader<PostsLoaderKey, Post[], string>

export function createPostsLoader(
  postsRepository: PostsPrismaRepository,
): PostsLoader {
  return new DataLoader<PostsLoaderKey, Post[], string>(
    async keys => {
      const authorIds = unique(keys.map(key => key.authorId))
      const draftsOf = unique(
        keys
          .filter(key => canSeeDraftsOf(key.authorId, key.viewerId))
          .map(key => key.authorId),
      )
      const posts = await postsRepository.findManyByAuthorIds(
        authorIds,
        draftsOf,
      )
      return keys.map(key =>
        posts.filter(
          post =>
            post.authorId === key.authorId &&
            isPostVisibleTo(post, key.viewerId),
        ),
      )
    },
    { cacheKeyFn: key => `${key.authorId}:${key.viewerId ?? ''}` },
  )
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}
