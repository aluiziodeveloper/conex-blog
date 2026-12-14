import { PostOutput } from '../dto/post-output'
import { PostsPrismaRepository } from '../repositories/posts-prisma.repository'
import { NotFoundError } from '@/shared/errors/not-found-error'
import { isPostVisibleTo } from '../rules/post-visibility'

export namespace GetPostUseCase {
  export type Input = {
    id: string
    viewerId?: string
  }

  export type Output = PostOutput

  export class UseCase {
    constructor(private postsRepository: PostsPrismaRepository) {}

    async execute(input: Input): Promise<Output> {
      const post = await this.postsRepository.findById(input.id)
      if (!isPostVisibleTo(post, input.viewerId)) {
        // RN07: same answer as a missing post, so a draft is not revealed.
        throw new NotFoundError(`Post not found using ID ${input.id}`)
      }
      return post as PostOutput
    }
  }
}
