import { AuthorOutput } from '../dto/author-output'
import { AuthorsPrismaRepository } from '../repositories/authors-prisma.repository'
import { ForbiddenError } from '@/shared/errors/forbidden-error'

export namespace DeleteAuthorUsecase {
  export type Input = {
    id: string
    currentAuthorId: string
  }

  export type Output = AuthorOutput

  export class Usecase {
    constructor(private authorsRepository: AuthorsPrismaRepository) {}

    async execute(input: Input): Promise<Output> {
      const { id, currentAuthorId } = input
      if (id !== currentAuthorId) {
        throw new ForbiddenError('Only the author can delete their own account')
      }
      const author = await this.authorsRepository.delete(id)
      return author
    }
  }
}
