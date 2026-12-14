import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'
import { JwtService } from '@nestjs/jwt'
import { execSync } from 'node:child_process'
import { AuthorDataBuilder } from '@/authors/helpers/author-data-builder'
import { AuthorsPrismaRepository } from '@/authors/repositories/authors-prisma.repository'
import { HashProvider } from '@/shared/providers/hash.provider'
import { InvalidCredentialsError } from '@/shared/errors/invalid-credentials-error'
import { LoginUseCase } from './login.usecase'

describe('LoginUseCase Integration Tests', () => {
  let usecase: LoginUseCase.UseCase
  const prisma = new PrismaClient({
    adapter: new PrismaPg(process.env.DATABASE_URL as string),
  })
  const hashProvider = new HashProvider()
  const jwtService = new JwtService({ secret: 'test-secret' })

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    await prisma.$connect()
    const repository = new AuthorsPrismaRepository(prisma as any)
    usecase = new LoginUseCase.UseCase(repository, hashProvider, jwtService)
  })

  beforeEach(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  async function createAuthor(password: string) {
    return prisma.author.create({
      data: {
        ...AuthorDataBuilder({ email: 'a@a.com' }),
        password: password && (await hashProvider.hash(password)),
      },
    })
  }

  test('should return an access token for valid credentials', async () => {
    const author = await createAuthor('12345678')

    const { accessToken } = await usecase.execute({
      email: 'a@a.com',
      password: '12345678',
    })

    const payload = await jwtService.verifyAsync(accessToken)
    expect(payload.sub).toBe(author.id)
    expect(payload.email).toBe('a@a.com')
  })

  test('should refuse a wrong password', async () => {
    await createAuthor('12345678')

    await expect(
      usecase.execute({ email: 'a@a.com', password: '87654321' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError)
  })

  test('should refuse an unknown email', async () => {
    await expect(
      usecase.execute({ email: 'b@b.com', password: '12345678' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError)
  })

  test('should refuse an author without a password', async () => {
    await createAuthor('')

    await expect(
      usecase.execute({ email: 'a@a.com', password: '' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError)
  })
})
