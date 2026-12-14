import { Test, TestingModule } from '@nestjs/testing'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'
import { execSync } from 'node:child_process'
import { NotFoundError } from '@/shared/errors/not-found-error'
import { AuthorsPrismaRepository } from '../repositories/authors-prisma.repository'
import { DeleteAuthorUsecase } from './delete-author.usecase'
import { AuthorDataBuilder } from '../helpers/author-data-builder'
import { ForbiddenError } from '@/shared/errors/forbidden-error'
import { ConflictError } from '@/shared/errors/conflict-error'
import { PostsDataBuilder } from '@/posts/helpers/posts-data-builder'

describe('DeleteAuthorUsecase Integration Tests', () => {
  let module: TestingModule
  let repository: AuthorsPrismaRepository
  let usecase: DeleteAuthorUsecase.Usecase
  const prisma = new PrismaClient({
    adapter: new PrismaPg(process.env.DATABASE_URL as string),
  })

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    await prisma.$connect()
    module = await Test.createTestingModule({}).compile()
    repository = new AuthorsPrismaRepository(prisma as any)
    usecase = new DeleteAuthorUsecase.Usecase(repository)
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
    const id = '796c5a25-1d3b-4228-9a75-06f416c6e218'
    await expect(() =>
      usecase.execute({ id, currentAuthorId: id }),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  test('should delete a author', async () => {
    const data = AuthorDataBuilder({})
    const author = await prisma.author.create({ data })

    const result = await usecase.execute({
      id: author.id,
      currentAuthorId: author.id,
    })
    expect(result).toStrictEqual(author)

    const authors = await prisma.author.findMany()
    expect(authors).toHaveLength(0)
  })

  test('should refuse to delete another author', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const other = await prisma.author.create({ data: AuthorDataBuilder({}) })

    await expect(
      usecase.execute({ id: author.id, currentAuthorId: other.id }),
    ).rejects.toBeInstanceOf(ForbiddenError)

    const authors = await prisma.author.findMany()
    expect(authors).toHaveLength(2)
  })

  test('should refuse to delete an author with posts', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })
    await prisma.post.create({
      data: { ...PostsDataBuilder({}), author: { connect: { id: author.id } } },
    })

    await expect(
      usecase.execute({ id: author.id, currentAuthorId: author.id }),
    ).rejects.toBeInstanceOf(ConflictError)

    expect(await prisma.author.count()).toBe(1)
    expect(await prisma.post.count()).toBe(1)
  })
})
