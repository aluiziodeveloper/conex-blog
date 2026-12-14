import { INestApplication, ValidationPipe } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '@/app.module'
import { PrismaService } from '@/database/prisma/prisma.service'
import { PubSubEngine } from 'graphql-subscriptions'
import { QueryCounter } from './query-counter'

export async function createTestApp(
  counter: QueryCounter,
  overrides: { pubSub?: PubSubEngine } = {},
): Promise<INestApplication> {
  const builder = Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(PrismaService)
    .useValue(counter.prisma)
    .overrideProvider('PrismaService')
    .useValue(counter.prisma)
  if (overrides.pubSub) {
    builder.overrideProvider('PUB_SUB').useValue(overrides.pubSub)
  }
  const moduleRef = await builder.compile()

  const app = moduleRef.createNestApplication()
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      errorHttpStatusCode: 422,
    }),
  )
  await app.init()
  return app
}
