import { createPostsLoader } from './posts.loader'

describe('PostsLoader', () => {
  const posts = [
    { id: '1', title: 'a', authorId: 'author-2', published: true },
    { id: '2', title: 'b', authorId: 'author-1', published: true },
    { id: '3', title: 'c', authorId: 'author-2', published: true },
  ]
  const draft = { id: '4', title: 'd', authorId: 'author-1', published: false }

  test('should load the posts of many authors with a single call', async () => {
    const repository = {
      findManyByAuthorIds: jest.fn().mockResolvedValue(posts),
    }
    const loader = createPostsLoader(repository as any)

    const result = await Promise.all([
      loader.load({ authorId: 'author-1' }),
      loader.load({ authorId: 'author-2' }),
      loader.load({ authorId: 'author-3' }),
    ])

    expect(repository.findManyByAuthorIds).toHaveBeenCalledTimes(1)
    expect(repository.findManyByAuthorIds).toHaveBeenCalledWith(
      ['author-1', 'author-2', 'author-3'],
      [],
    )
    expect(result).toEqual([[posts[1]], [posts[0], posts[2]], []])
  })

  test('should ask for the drafts only of the author who is the viewer', async () => {
    const repository = {
      findManyByAuthorIds: jest.fn().mockResolvedValue([...posts, draft]),
    }
    const loader = createPostsLoader(repository as any)

    const result = await Promise.all([
      loader.load({ authorId: 'author-1', viewerId: 'author-1' }),
      loader.load({ authorId: 'author-2', viewerId: 'author-1' }),
    ])

    expect(repository.findManyByAuthorIds).toHaveBeenCalledTimes(1)
    expect(repository.findManyByAuthorIds).toHaveBeenCalledWith(
      ['author-1', 'author-2'],
      ['author-1'],
    )
    expect(result).toEqual([
      [posts[1], draft],
      [posts[0], posts[2]],
    ])
  })

  test('should keep the lists of different viewers apart in the cache', async () => {
    const repository = {
      findManyByAuthorIds: jest.fn().mockResolvedValue([posts[1], draft]),
    }
    const loader = createPostsLoader(repository as any)

    const [asOwner, asAnonymous] = await Promise.all([
      loader.load({ authorId: 'author-1', viewerId: 'author-1' }),
      loader.load({ authorId: 'author-1' }),
    ])

    expect(repository.findManyByAuthorIds).toHaveBeenCalledTimes(1)
    expect(asOwner).toEqual([posts[1], draft])
    expect(asAnonymous).toEqual([posts[1]])
  })
})
