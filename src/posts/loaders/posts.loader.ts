import DataLoader from 'dataloader'
import { Post } from '../graphql/models/post'
import { PostsPrismaRepository } from '../repositories/posts-prisma.repository'

export type PostsLoader = DataLoader<string, Post[]>

export function createPostsLoader(
  postsRepository: PostsPrismaRepository,
): PostsLoader {
  return new DataLoader<string, Post[]>(async authorIds => {
    const posts = await postsRepository.findManyByAuthorIds([...authorIds])
    return authorIds.map(authorId =>
      posts.filter(post => post.authorId === authorId),
    )
  })
}
