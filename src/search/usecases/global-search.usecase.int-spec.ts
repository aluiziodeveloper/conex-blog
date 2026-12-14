import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'
import { execSync } from 'node:child_process'
import { AuthorDataBuilder } from '@/authors/helpers/author-data-builder'
import { AuthorsPrismaRepository } from '@/authors/repositories/authors-prisma.repository'
import { PostsDataBuilder } from '@/posts/helpers/posts-data-builder'
import { PostsPrismaRepository } from '@/posts/repositories/posts-prisma.repository'
import { BadRequestError } from '@/shared/errors/bad-request-error'
import { GlobalSearchUseCase } from './global-search.usecase'

describe('GlobalSearchUseCase Integration Tests', () => {
  let usecase: GlobalSearchUseCase.UseCase
  const prisma = new PrismaClient({
    adapter: new PrismaPg(process.env.DATABASE_URL as string),
  })

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    await prisma.$connect()
    usecase = new GlobalSearchUseCase.UseCase(
      new AuthorsPrismaRepository(prisma as any),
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

  test('should find authors by name or email, ignoring case', async () => {
    const byName = await prisma.author.create({
      data: AuthorDataBuilder({ name: 'Ana Nest', email: 'ana@a.com' }),
    })
    const byEmail = await prisma.author.create({
      data: AuthorDataBuilder({ name: 'Bia', email: 'bia@nest.dev' }),
    })
    await prisma.author.create({
      data: AuthorDataBuilder({ name: 'Caio', email: 'caio@a.com' }),
    })

    const result = await usecase.execute({ term: 'NEST' })

    expect(result).toHaveLength(2)
    expect(result).toEqual(expect.arrayContaining([byName, byEmail]))
  })

  test('should find only published posts by title', async () => {
    const author = await prisma.author.create({
      data: AuthorDataBuilder({ name: 'Ana', email: 'ana@a.com' }),
    })
    const published = await prisma.post.create({
      data: {
        ...PostsDataBuilder({ title: 'Union types', published: true }),
        author: { connect: { id: author.id } },
      },
    })
    await prisma.post.create({
      data: {
        ...PostsDataBuilder({ title: 'Union draft', published: false }),
        author: { connect: { id: author.id } },
      },
    })

    const result = await usecase.execute({ term: 'union' })

    expect(result).toEqual([published])
  })

  test('should refuse an empty term', async () => {
    await expect(usecase.execute({ term: '  ' })).rejects.toBeInstanceOf(
      BadRequestError,
    )
  })
})
