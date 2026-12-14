import { Test, TestingModule } from '@nestjs/testing'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'
import { execSync } from 'node:child_process'
import { NotFoundError } from '@/shared/errors/not-found-error'
import { AuthorsPrismaRepository } from '../repositories/authors-prisma.repository'
import { UpdateAuthorUsecase } from './update-author.usecase'
import { AuthorDataBuilder } from '../helpers/author-data-builder'
import { BadRequestError } from '@/shared/errors/bad-request-error'
import { ConflictError } from '@/shared/errors/conflict-error'
import { ForbiddenError } from '@/shared/errors/forbidden-error'

describe('UpdateAuthorUsecase Integration Tests', () => {
  let module: TestingModule
  let repository: AuthorsPrismaRepository
  let usecase: UpdateAuthorUsecase.Usecase
  const prisma = new PrismaClient({
    adapter: new PrismaPg(process.env.DATABASE_URL as string),
  })

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    await prisma.$connect()
    module = await Test.createTestingModule({}).compile()
    repository = new AuthorsPrismaRepository(prisma as any)
    usecase = new UpdateAuthorUsecase.Usecase(repository)
  })

  beforeEach(async () => {
    await prisma.author.deleteMany()
  })

  afterAll(async () => {
    await module.close()
    await prisma.$disconnect()
  })

  test('should throws an error when the id is not provided', async () => {
    const data = {
      id: null,
      currentAuthorId: null,
    }
    await expect(() => usecase.execute(data)).rejects.toBeInstanceOf(
      BadRequestError,
    )
  })

  test('should throws an error when provided email is duplicated', async () => {
    const data = AuthorDataBuilder({ email: 'a@a.com' })
    await prisma.author.create({ data })
    const secondAuthor = await prisma.author.create({
      data: AuthorDataBuilder({}),
    })

    await expect(() =>
      usecase.execute({
        id: secondAuthor.id,
        email: 'a@a.com',
        currentAuthorId: secondAuthor.id,
      }),
    ).rejects.toBeInstanceOf(ConflictError)
  })

  test('should be able to update author', async () => {
    const data = AuthorDataBuilder({})
    const author = await prisma.author.create({ data })

    const result = await usecase.execute({
      id: author.id,
      name: 'Name updated',
      email: 'a@a.com',
      currentAuthorId: author.id,
    })
    expect(result.name).toEqual('Name updated')
    expect(result.email).toEqual('a@a.com')
  })

  test('should refuse to update another author', async () => {
    const author = await prisma.author.create({ data: AuthorDataBuilder({}) })
    const other = await prisma.author.create({ data: AuthorDataBuilder({}) })

    await expect(
      usecase.execute({
        id: author.id,
        name: 'Name updated',
        currentAuthorId: other.id,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError)

    const stored = await prisma.author.findUnique({ where: { id: author.id } })
    expect(stored.name).toEqual(author.name)
  })
})
