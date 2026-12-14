import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'

export type QueryCounter = {
  prisma: PrismaClient
  queries: string[]
  reset(): void
}

export function createQueryCounter(): QueryCounter {
  const prisma = new PrismaClient({
    adapter: new PrismaPg(process.env.DATABASE_URL as string),
    log: [{ emit: 'event', level: 'query' }],
  })
  const queries: string[] = []
  prisma.$on('query', event => {
    queries.push(event.query)
  })
  return {
    prisma,
    queries,
    reset() {
      queries.length = 0
    },
  }
}
