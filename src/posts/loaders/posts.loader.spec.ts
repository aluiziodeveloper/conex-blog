import { createPostsLoader } from './posts.loader'

describe('PostsLoader', () => {
  const posts = [
    { id: '1', title: 'a', authorId: 'author-2' },
    { id: '2', title: 'b', authorId: 'author-1' },
    { id: '3', title: 'c', authorId: 'author-2' },
  ]

  test('should load the posts of many authors with a single call', async () => {
    const repository = {
      findManyByAuthorIds: jest.fn().mockResolvedValue(posts),
    }
    const loader = createPostsLoader(repository as any)

    const result = await Promise.all([
      loader.load('author-1'),
      loader.load('author-2'),
      loader.load('author-3'),
    ])

    expect(repository.findManyByAuthorIds).toHaveBeenCalledTimes(1)
    expect(repository.findManyByAuthorIds).toHaveBeenCalledWith([
      'author-1',
      'author-2',
      'author-3',
    ])
    expect(result).toEqual([[posts[1]], [posts[0], posts[2]], []])
  })
})
