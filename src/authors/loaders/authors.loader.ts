import DataLoader from 'dataloader'
import { Author } from '../graphql/models/author'
import { AuthorsPrismaRepository } from '../repositories/authors-prisma.repository'
import { NotFoundError } from '@/shared/errors/not-found-error'

export type AuthorsLoader = DataLoader<string, Author>

export function createAuthorsLoader(
  authorsRepository: AuthorsPrismaRepository,
): AuthorsLoader {
  return new DataLoader<string, Author>(async ids => {
    const authors = await authorsRepository.findManyByIds([...ids])
    const byId = new Map(authors.map(author => [author.id, author]))
    return ids.map(
      id =>
        byId.get(id) ?? new NotFoundError(`Author not found using ID ${id}`),
    )
  })
}
