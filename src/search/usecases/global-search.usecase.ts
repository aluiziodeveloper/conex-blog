import { AuthorOutput } from '@/authors/dto/author-output'
import { AuthorsPrismaRepository } from '@/authors/repositories/authors-prisma.repository'
import { PostOutput } from '@/posts/dto/post-output'
import { PostsPrismaRepository } from '@/posts/repositories/posts-prisma.repository'
import { BadRequestError } from '@/shared/errors/bad-request-error'

export namespace GlobalSearchUseCase {
  export type Input = {
    term: string
  }

  export type Output = Array<AuthorOutput | PostOutput>

  export class UseCase {
    constructor(
      private authorsRepository: AuthorsPrismaRepository,
      private postsRepository: PostsPrismaRepository,
    ) {}

    async execute(input: Input): Promise<Output> {
      const term = input.term?.trim()
      if (!term) {
        throw new BadRequestError('Search term not provided')
      }

      const [authors, posts] = await Promise.all([
        this.authorsRepository.search({ filter: term }),
        this.postsRepository.findPublishedByTitle(term),
      ])
      return [...authors.items, ...(posts as PostOutput[])]
    }
  }
}
