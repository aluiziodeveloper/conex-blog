import {
  Args,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
  Subscription,
} from '@nestjs/graphql'
import { PubSub } from 'graphql-subscriptions'
import { POST_PUBLISHED } from '@/posts/events/post-published'
import { Post } from '../models/post'
import { Inject, UseGuards } from '@nestjs/common'
import { CreatePostUseCase } from '@/posts/usecases/create-post.usecase'
import { CreatePostInput } from '../inputs/create-post.input'
import { GetAuthorUsecase } from '@/authors/usecases/get-author.usecase'
import { GetPostUseCase } from '@/posts/usecases/get-post.usecase'
import { PostIdArgs } from '../args/post-id.args'
import { PublishPostUseCase } from '@/posts/usecases/publish-post.usecase'
import { UnpublishPostUseCase } from '@/posts/usecases/unpublish-post.usecase'
import { GqlAuthGuard } from '@/auth/guards/gql-auth.guard'
import type { AuthenticatedAuthor } from '@/auth/guards/gql-auth.guard'
import { CurrentAuthor } from '@/auth/decorators/current-author.decorator'
import { OptionalGqlAuthGuard } from '@/auth/guards/optional-gql-auth.guard'

@Resolver(() => Post)
export class PostsResolver {
  @Inject(CreatePostUseCase.UseCase)
  private createPostUseCase: CreatePostUseCase.UseCase

  @Inject(GetAuthorUsecase.Usecase)
  private getAuthorUseCase: GetAuthorUsecase.Usecase

  @Inject(GetPostUseCase.UseCase)
  private getPostUseCase: GetPostUseCase.UseCase

  @Inject(PublishPostUseCase.UseCase)
  private publishPostUseCase: PublishPostUseCase.UseCase

  @Inject(UnpublishPostUseCase.UseCase)
  private unpublishPostUseCase: UnpublishPostUseCase.UseCase

  @Inject('PUB_SUB')
  private pubSub: PubSub

  @Query(() => Post)
  @UseGuards(OptionalGqlAuthGuard)
  async getPostById(
    @Args() { id }: PostIdArgs,
    @CurrentAuthor() viewer?: AuthenticatedAuthor,
  ) {
    return this.getPostUseCase.execute({ id, viewerId: viewer?.id })
  }

  @Mutation(() => Post)
  @UseGuards(GqlAuthGuard)
  async createPost(
    @Args('data') data: CreatePostInput,
    @CurrentAuthor() author: AuthenticatedAuthor,
  ) {
    const { title, content } = data
    return this.createPostUseCase.execute({
      title,
      content,
      authorId: author.id,
    })
  }

  @Mutation(() => Post)
  @UseGuards(GqlAuthGuard)
  async publishPost(
    @Args() { id }: PostIdArgs,
    @CurrentAuthor() author: AuthenticatedAuthor,
  ) {
    return this.publishPostUseCase.execute({ id, authorId: author.id })
  }

  @Mutation(() => Post)
  @UseGuards(GqlAuthGuard)
  async unpublishPost(
    @Args() { id }: PostIdArgs,
    @CurrentAuthor() author: AuthenticatedAuthor,
  ) {
    return this.unpublishPostUseCase.execute({ id, authorId: author.id })
  }

  @Subscription(() => Post, {
    nullable: true,
    filter: (payload, variables) =>
      !variables.authorId ||
      payload.postPublished.authorId === variables.authorId,
  })
  postPublished(@Args('authorId', { nullable: true }) _authorId?: string) {
    return this.pubSub.asyncIterableIterator(POST_PUBLISHED)
  }

  @ResolveField()
  author(@Parent() post: Post) {
    return this.getAuthorUseCase.execute({ id: post.authorId })
  }
}
