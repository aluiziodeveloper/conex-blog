import { Test, TestingModule } from '@nestjs/testing'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'
import { execSync } from 'node:child_process'
import { NotFoundError } from '@/shared/errors/not-found-error'
import { PostsPrismaRepository } from './posts-prisma.repository'
import { PostsDataBuilder } from '../helpers/posts-data-builder'
import { AuthorDataBuilder } from '@/authors/helpers/author-data-builder'

describe('PostsPrismaRepository Integration Tests', () => {
  let module: TestingModule
  let repository: PostsPrismaRepository
  const prisma = new PrismaClient({
    adapter: new PrismaPg(process.env.DATABASE_URL as string),
  })

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    await prisma.$connect()
    module = await Test.createTestingModule({}).compile()
    repository = new PostsPrismaRepository(prisma as any)
  })

  beforeEach(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
  })

  afterAll(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
    await module.close()
    await prisma.$disconnect()
  })

  test('should throws an error when the id is not found', async () => {
    await expect(
      repository.findById('796c5a25-1d3b-4228-9a75-06f416c6e218'),
    ).rejects.toThrow(
      new NotFoundError(
        'Post not found using ID 796c5a25-1d3b-4228-9a75-06f416c6e218',
      ),
    )
  })

  test('should find a post by id', async () => {
    const postData = PostsDataBuilder({})
    const authorData = AuthorDataBuilder({})
    const author = await prisma.author.create({ data: authorData })

    const post = await prisma.post.create({
      data: {
        ...postData,
        author: {
          connect: { ...author },
        },
      },
    })

    const result = await repository.findById(post.id)
    expect(result).toStrictEqual(post)
  })

  test('should create a post', async () => {
    const postData = PostsDataBuilder({})
    const authorData = AuthorDataBuilder({})
    const author = await prisma.author.create({ data: authorData })

    const result = await repository.create({ ...postData, authorId: author.id })
    expect(result).toMatchObject(postData)
  })

  test('should throws an error when updating a post not found', async () => {
    const data = PostsDataBuilder({})
    const post = {
      ...data,
      id: '796c5a25-1d3b-4228-9a75-06f416c6e218',
      authorId: '796c5a25-1d3b-4228-9a75-06f416c6e218',
    }
    await expect(repository.update(post)).rejects.toThrow(
      new NotFoundError(
        'Post not found using ID 796c5a25-1d3b-4228-9a75-06f416c6e218',
      ),
    )
  })

  test('should update a post', async () => {
    const postData = PostsDataBuilder({})
    const authorData = AuthorDataBuilder({})
    const author = await prisma.author.create({ data: authorData })

    const post = await repository.create({ ...postData, authorId: author.id })
    const result = await repository.update({
      ...post,
      published: true,
      title: 'title-updated',
    })
    expect(result.published).toEqual(true)
    expect(result.title).toEqual('title-updated')
  })

  test('should return null when it does not find an post with the slug provided', async () => {
    const result = await repository.findBySlug('fake-slug-data')
    expect(result).toBeNull()
  })

  test('should find a post by slug', async () => {
    const postData = PostsDataBuilder({})
    const authorData = AuthorDataBuilder({})
    const author = await prisma.author.create({ data: authorData })

    const post = await prisma.post.create({
      data: {
        ...postData,
        author: {
          connect: { ...author },
        },
      },
    })

    const result = await repository.findBySlug(post.slug)
    expect(result).toStrictEqual(post)
  })

  test('should return an empty list when the author has no posts', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })

    const result = await repository.findByAuthorId(author.id)
    expect(result).toStrictEqual([])
  })

  test('should find only the posts of the author', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const other = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const createdAt = new Date()
    const first = await prisma.post.create({
      data: {
        ...PostsDataBuilder({ createdAt }),
        author: { connect: { id: author.id } },
      },
    })
    const second = await prisma.post.create({
      data: {
        ...PostsDataBuilder({ createdAt: new Date(createdAt.getTime() + 1) }),
        author: { connect: { id: author.id } },
      },
    })
    await prisma.post.create({
      data: { ...PostsDataBuilder({}), author: { connect: { id: other.id } } },
    })

    const result = await repository.findByAuthorId(author.id)
    expect(result).toStrictEqual([first, second])
  })

  test('should find the posts of many authors in a single query', async () => {
    const first = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const second = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const other = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const postOfFirst = await prisma.post.create({
      data: {
        ...PostsDataBuilder({ published: true }),
        author: { connect: { id: first.id } },
      },
    })
    const postOfSecond = await prisma.post.create({
      data: {
        ...PostsDataBuilder({ published: true }),
        author: { connect: { id: second.id } },
      },
    })
    await prisma.post.create({
      data: {
        ...PostsDataBuilder({ published: true }),
        author: { connect: { id: other.id } },
      },
    })

    const result = await repository.findManyByAuthorIds([first.id, second.id])
    expect(result).toHaveLength(2)
    expect(result).toEqual(expect.arrayContaining([postOfFirst, postOfSecond]))
  })

  test('should find drafts only of the authors in draftsOf', async () => {
    const owner = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const other = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const published = await prisma.post.create({
      data: {
        ...PostsDataBuilder({ published: true }),
        author: { connect: { id: other.id } },
      },
    })
    const draftOfOwner = await prisma.post.create({
      data: {
        ...PostsDataBuilder({ published: false }),
        author: { connect: { id: owner.id } },
      },
    })
    await prisma.post.create({
      data: {
        ...PostsDataBuilder({ published: false }),
        author: { connect: { id: other.id } },
      },
    })

    const anonymous = await repository.findManyByAuthorIds([owner.id, other.id])
    expect(anonymous).toStrictEqual([published])

    const asOwner = await repository.findManyByAuthorIds(
      [owner.id, other.id],
      [owner.id],
    )
    expect(asOwner).toHaveLength(2)
    expect(asOwner).toEqual(expect.arrayContaining([published, draftOfOwner]))
  })

  test('should find published posts by title, ignoring case', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const published = await prisma.post.create({
      data: {
        ...PostsDataBuilder({ title: 'Enum em GraphQL', published: true }),
        author: { connect: { id: author.id } },
      },
    })
    await prisma.post.create({
      data: {
        ...PostsDataBuilder({ title: 'Rascunho de enum', published: false }),
        author: { connect: { id: author.id } },
      },
    })
    await prisma.post.create({
      data: {
        ...PostsDataBuilder({ title: 'Outro assunto', published: true }),
        author: { connect: { id: author.id } },
      },
    })

    const result = await repository.findPublishedByTitle('ENUM')
    expect(result).toStrictEqual([published])
  })
})
