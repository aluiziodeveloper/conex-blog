import { NotFoundError } from '@/shared/errors/not-found-error'
import { createAuthorsLoader } from './authors.loader'

describe('AuthorsLoader', () => {
  const authors = [
    { id: 'author-2', name: 'Bia' },
    { id: 'author-1', name: 'Ana' },
  ]

  test('should load many authors with a single call, in the order of the keys', async () => {
    const repository = {
      findManyByIds: jest.fn().mockResolvedValue(authors),
    }
    const loader = createAuthorsLoader(repository as any)

    const result = await Promise.all([
      loader.load('author-1'),
      loader.load('author-2'),
      loader.load('author-1'),
    ])

    expect(repository.findManyByIds).toHaveBeenCalledTimes(1)
    expect(repository.findManyByIds).toHaveBeenCalledWith([
      'author-1',
      'author-2',
    ])
    expect(result).toEqual([authors[1], authors[0], authors[1]])
  })

  test('should reject only the key of an author that does not exist', async () => {
    const repository = {
      findManyByIds: jest.fn().mockResolvedValue([authors[1]]),
    }
    const loader = createAuthorsLoader(repository as any)

    const [found, missing] = await Promise.allSettled([
      loader.load('author-1'),
      loader.load('author-3'),
    ])

    expect(found).toEqual({ status: 'fulfilled', value: authors[1] })
    expect(missing).toEqual({
      status: 'rejected',
      reason: new NotFoundError('Author not found using ID author-3'),
    })
  })
})
