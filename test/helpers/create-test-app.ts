import { INestApplication, ValidationPipe } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { AppModule } from '@/app.module'
import { PrismaService } from '@/database/prisma/prisma.service'
import { QueryCounter } from './query-counter'

export async function createTestApp(
  counter: QueryCounter,
): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(PrismaService)
    .useValue(counter.prisma)
    .overrideProvider('PrismaService')
    .useValue(counter.prisma)
    .compile()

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
