import { Test, TestingModule } from '@nestjs/testing'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'
import { execSync } from 'node:child_process'
import { NotFoundError } from '@/shared/errors/not-found-error'
import { AuthorDataBuilder } from '../helpers/author-data-builder'
import { AuthorsPrismaRepository } from '../repositories/authors-prisma.repository'
import { CreateAuthorUsecase } from './create-author.usecase'
import { ConflictError } from '@/shared/errors/conflict-error'
import { BadRequestError } from '@/shared/errors/bad-request-error'
import { HashProvider } from '@/shared/providers/hash.provider'

describe('CreateAuthorUsecase Integration Tests', () => {
  let module: TestingModule
  let repository: AuthorsPrismaRepository
  let usecase: CreateAuthorUsecase.Usecase
  const prisma = new PrismaClient({
    adapter: new PrismaPg(process.env.DATABASE_URL as string),
  })

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    await prisma.$connect()
    module = await Test.createTestingModule({}).compile()
    repository = new AuthorsPrismaRepository(prisma as any)
    usecase = new CreateAuthorUsecase.Usecase(repository, new HashProvider())
  })

  beforeEach(async () => {
    await prisma.author.deleteMany()
  })

  afterAll(async () => {
    await module.close()
    await prisma.$disconnect()
  })

  test('should create a author', async () => {
    const data = AuthorDataBuilder({})

    const author = await usecase.execute({ ...data, password: '12345678' })

    expect(author.id).toBeDefined()
    expect(author.createdAt).toBeInstanceOf(Date)
    expect(author).toMatchObject(data)
  })

  test('should store the password as a salt:hash', async () => {
    const data = AuthorDataBuilder({})

    await usecase.execute({ ...data, password: '12345678' })

    const stored = await prisma.author.findUnique({
      where: { email: data.email },
    })
    expect(stored.password).not.toBe('12345678')
    expect(stored.password).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/)
  })

  test('should throws error when password not provided', async () => {
    const data = AuthorDataBuilder({})
    await expect(() =>
      usecase.execute({ ...data, password: '' }),
    ).rejects.toBeInstanceOf(BadRequestError)
  })

  test('should not be able to create with same email twice', async () => {
    const data = {
      ...AuthorDataBuilder({ email: 'a@a.com' }),
      password: '12345678',
    }
    await usecase.execute(data)

    await expect(() => usecase.execute(data)).rejects.toBeInstanceOf(
      ConflictError,
    )
  })

  test('should throws error when name not provided', async () => {
    const data = { ...AuthorDataBuilder({}), password: '12345678' }
    data.name = null
    await expect(() => usecase.execute(data)).rejects.toBeInstanceOf(
      BadRequestError,
    )
  })

  test('should throws error when email not provided', async () => {
    const data = { ...AuthorDataBuilder({}), password: '12345678' }
    data.email = null
    await expect(() => usecase.execute(data)).rejects.toBeInstanceOf(
      BadRequestError,
    )
  })
})
