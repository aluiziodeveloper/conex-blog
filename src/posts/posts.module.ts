import { DatabaseModule } from '@/database/database.module'
import { PrismaService } from '@/database/prisma/prisma.service'
import { Module } from '@nestjs/common'
import { PostsPrismaRepository } from './repositories/posts-prisma.repository'
import { CreatePostUseCase } from './usecases/create-post.usecase'
import { AuthorsPrismaRepository } from '@/authors/repositories/authors-prisma.repository'
import { GetPostUseCase } from './usecases/get-post.usecase'
import { PublishPostUseCase } from './usecases/publish-post.usecase'
import { UnpublishPostUseCase } from './usecases/unpublish-post.usecase'
import { PostsResolver } from './graphql/resolvers/posts.resolver'
import { GetAuthorUsecase } from '@/authors/usecases/get-author.usecase'
import { createPostsLoader } from './loaders/posts.loader'
import { AuthModule } from '@/auth/auth.module'
import { PubSub } from 'graphql-subscriptions'

@Module({
  imports: [DatabaseModule, AuthModule],
  providers: [
    PostsResolver,
    {
      provide: 'PrismaService',
      useClass: PrismaService,
    },
    {
      provide: 'PostsRepository',
      useFactory: (prismaService: PrismaService) => {
        return new PostsPrismaRepository(prismaService)
      },
      inject: ['PrismaService'],
    },
    {
      provide: 'AuthorsRepository',
      useFactory: (prismaService: PrismaService) => {
        return new AuthorsPrismaRepository(prismaService)
      },
      inject: ['PrismaService'],
    },
    {
      provide: CreatePostUseCase.UseCase,
      useFactory: (
        postsRepository: PostsPrismaRepository,
        authorsRepository: AuthorsPrismaRepository,
      ) => {
        return new CreatePostUseCase.UseCase(postsRepository, authorsRepository)
      },
      inject: ['PostsRepository', 'AuthorsRepository'],
    },
    {
      provide: GetPostUseCase.UseCase,
      useFactory: (postsRepository: PostsPrismaRepository) => {
        return new GetPostUseCase.UseCase(postsRepository)
      },
      inject: ['PostsRepository'],
    },
    {
      provide: 'PUB_SUB',
      useValue: new PubSub(),
    },
    {
      provide: PublishPostUseCase.UseCase,
      useFactory: (postsRepository: PostsPrismaRepository, pubSub: PubSub) => {
        return new PublishPostUseCase.UseCase(postsRepository, pubSub)
      },
      inject: ['PostsRepository', 'PUB_SUB'],
    },
    {
      provide: UnpublishPostUseCase.UseCase,
      useFactory: (postsRepository: PostsPrismaRepository) => {
        return new UnpublishPostUseCase.UseCase(postsRepository)
      },
      inject: ['PostsRepository'],
    },
    {
      provide: GetAuthorUsecase.Usecase,
      useFactory: (authorsRepository: AuthorsPrismaRepository) => {
        return new GetAuthorUsecase.Usecase(authorsRepository)
      },
      inject: ['AuthorsRepository'],
    },
    {
      provide: 'PostsLoaderFactory',
      useFactory: (postsRepository: PostsPrismaRepository) => {
        return () => createPostsLoader(postsRepository)
      },
      inject: ['PostsRepository'],
    },
  ],
  exports: ['PostsLoaderFactory'],
})
export class PostsModule {}
