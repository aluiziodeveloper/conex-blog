import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'
import { execSync } from 'node:child_process'
import { AuthorDataBuilder } from '@/authors/helpers/author-data-builder'
import { AuthorsPrismaRepository } from '@/authors/repositories/authors-prisma.repository'
import { NotFoundError } from '@/shared/errors/not-found-error'
import { PostsPrismaRepository } from '../repositories/posts-prisma.repository'
import { CreatePostUseCase } from './create-post.usecase'

describe('CreatePostUseCase Integration Tests', () => {
  let usecase: CreatePostUseCase.UseCase
  const prisma = new PrismaClient({
    adapter: new PrismaPg(process.env.DATABASE_URL as string),
  })

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    await prisma.$connect()
    usecase = new CreatePostUseCase.UseCase(
      new PostsPrismaRepository(prisma as any),
      new AuthorsPrismaRepository(prisma as any),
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

  test('should create an unpublished post of the given author', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })

    const post = await usecase.execute({
      title: 'Meu Post',
      content: 'Conteúdo',
      authorId: author.id,
    })

    expect(post).toMatchObject({
      title: 'Meu Post',
      slug: 'meu-post',
      published: false,
      authorId: author.id,
    })
  })

  test('should refuse an author that does not exist', async () => {
    await expect(
      usecase.execute({
        title: 'Meu Post',
        content: 'Conteúdo',
        authorId: '796c5a25-1d3b-4228-9a75-06f416c6e218',
      }),
    ).rejects.toBeInstanceOf(NotFoundError)
  })
})
