import { Module } from '@nestjs/common'
import { DatabaseModule } from '@/database/database.module'
import { PrismaService } from '@/database/prisma/prisma.service'
import { AuthorsPrismaRepository } from '@/authors/repositories/authors-prisma.repository'
import { PostsPrismaRepository } from '@/posts/repositories/posts-prisma.repository'
import { GlobalSearchUseCase } from './usecases/global-search.usecase'
import { SearchResolver } from './graphql/resolvers/search.resolver'

@Module({
  imports: [DatabaseModule],
  providers: [
    SearchResolver,
    {
      provide: 'PrismaService',
      useClass: PrismaService,
    },
    {
      provide: 'AuthorsRepository',
      useFactory: (prisma: PrismaService) => {
        return new AuthorsPrismaRepository(prisma)
      },
      inject: ['PrismaService'],
    },
    {
      provide: 'PostsRepository',
      useFactory: (prisma: PrismaService) => {
        return new PostsPrismaRepository(prisma)
      },
      inject: ['PrismaService'],
    },
    {
      provide: GlobalSearchUseCase.UseCase,
      useFactory: (
        authorsRepository: AuthorsPrismaRepository,
        postsRepository: PostsPrismaRepository,
      ) => {
        return new GlobalSearchUseCase.UseCase(
          authorsRepository,
          postsRepository,
        )
      },
      inject: ['AuthorsRepository', 'PostsRepository'],
    },
  ],
})
export class SearchModule {}
