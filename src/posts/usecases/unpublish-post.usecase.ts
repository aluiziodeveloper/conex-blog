import { PostOutput } from '../dto/post-output'
import { PostsPrismaRepository } from '../repositories/posts-prisma.repository'
import { ForbiddenError } from '@/shared/errors/forbidden-error'

export namespace UnpublishPostUseCase {
  export type Input = {
    id: string
    authorId: string
  }

  export type Output = PostOutput

  export class UseCase {
    constructor(private postsRepository: PostsPrismaRepository) {}

    async execute(input: Input): Promise<Output> {
      const post = await this.postsRepository.findById(input.id)
      if (post.authorId !== input.authorId) {
        throw new ForbiddenError('Only the author can change this post')
      }

      post.published = false

      const postUpdated = await this.postsRepository.update(post)
      return postUpdated as PostOutput
    }
  }
}
