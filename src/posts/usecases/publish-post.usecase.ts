import { PostOutput } from '../dto/post-output'
import { PostsPrismaRepository } from '../repositories/posts-prisma.repository'
import { ForbiddenError } from '@/shared/errors/forbidden-error'
import { PubSubEngine } from 'graphql-subscriptions'
import { POST_PUBLISHED } from '../events/post-published'

export namespace PublishPostUseCase {
  export type Input = {
    id: string
    authorId: string
  }

  export type Output = PostOutput

  export class UseCase {
    constructor(
      private postsRepository: PostsPrismaRepository,
      private pubSub: PubSubEngine,
    ) {}

    async execute(input: Input): Promise<Output> {
      const post = await this.postsRepository.findById(input.id)
      if (post.authorId !== input.authorId) {
        throw new ForbiddenError('Only the author can change this post')
      }

      if (post.published) {
        // Already published: no write and no repeated postPublished event.
        return post as PostOutput
      }

      post.published = true

      const postUpdated = await this.postsRepository.update(post)
      await this.pubSub.publish(POST_PUBLISHED, { postPublished: postUpdated })
      return postUpdated as PostOutput
    }
  }
}
