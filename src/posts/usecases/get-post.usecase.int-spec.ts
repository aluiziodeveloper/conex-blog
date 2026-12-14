import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'
import { execSync } from 'node:child_process'
import { AuthorDataBuilder } from '@/authors/helpers/author-data-builder'
import { NotFoundError } from '@/shared/errors/not-found-error'
import { PostsDataBuilder } from '../helpers/posts-data-builder'
import { PostsPrismaRepository } from '../repositories/posts-prisma.repository'
import { GetPostUseCase } from './get-post.usecase'

describe('GetPostUseCase Integration Tests', () => {
  let usecase: GetPostUseCase.UseCase
  const prisma = new PrismaClient({
    adapter: new PrismaPg(process.env.DATABASE_URL as string),
  })

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    await prisma.$connect()
    usecase = new GetPostUseCase.UseCase(
      new PostsPrismaRepository(prisma as any),
    )
  })

  beforeEach(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
  })

  afterAll(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
    await prisma.$disconnect()
  })

  async function createPostOf(authorId: string, published: boolean) {
    return prisma.post.create({
      data: {
        ...PostsDataBuilder({ published }),
        author: { connect: { id: authorId } },
      },
    })
  }

  test('should return a published post to anyone', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const post = await createPostOf(author.id, true)

    const result = await usecase.execute({ id: post.id })

    expect(result).toStrictEqual(post)
  })

  test('should return a draft to its author', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const post = await createPostOf(author.id, false)

    const result = await usecase.execute({ id: post.id, viewerId: author.id })

    expect(result).toStrictEqual(post)
  })

  test('should hide a draft from another author with NotFoundError', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const other = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const post = await createPostOf(author.id, false)

    await expect(
      usecase.execute({ id: post.id, viewerId: other.id }),
    ).rejects.toThrow(new NotFoundError(`Post not found using ID ${post.id}`))
  })

  test('should hide a draft from an anonymous request with NotFoundError', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const post = await createPostOf(author.id, false)

    await expect(usecase.execute({ id: post.id })).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })
})
