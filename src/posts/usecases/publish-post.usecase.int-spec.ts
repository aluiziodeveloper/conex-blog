import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'
import { execSync } from 'node:child_process'
import { AuthorDataBuilder } from '@/authors/helpers/author-data-builder'
import { ForbiddenError } from '@/shared/errors/forbidden-error'
import { NotFoundError } from '@/shared/errors/not-found-error'
import { PostsDataBuilder } from '../helpers/posts-data-builder'
import { PostsPrismaRepository } from '../repositories/posts-prisma.repository'
import { PublishPostUseCase } from './publish-post.usecase'

describe('PublishPostUseCase Integration Tests', () => {
  let usecase: PublishPostUseCase.UseCase
  const prisma = new PrismaClient({
    adapter: new PrismaPg(process.env.DATABASE_URL as string),
  })

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    await prisma.$connect()
    usecase = new PublishPostUseCase.UseCase(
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

  async function createPostOf(authorId: string) {
    return prisma.post.create({
      data: {
        ...PostsDataBuilder({ published: false }),
        author: { connect: { id: authorId } },
      },
    })
  }

  test('should let the author publish the post', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const post = await createPostOf(author.id)

    const result = await usecase.execute({ id: post.id, authorId: author.id })

    expect(result.published).toBe(true)
  })

  test('should refuse another author', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const other = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const post = await createPostOf(author.id)

    await expect(
      usecase.execute({ id: post.id, authorId: other.id }),
    ).rejects.toBeInstanceOf(ForbiddenError)

    const stored = await prisma.post.findUnique({ where: { id: post.id } })
    expect(stored.published).toBe(false)
  })

  test('should throw NotFoundError for a post that does not exist', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })

    await expect(
      usecase.execute({
        id: '796c5a25-1d3b-4228-9a75-06f416c6e218',
        authorId: author.id,
      }),
    ).rejects.toBeInstanceOf(NotFoundError)
  })
})
