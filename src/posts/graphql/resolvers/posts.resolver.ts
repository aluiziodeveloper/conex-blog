import {
  Args,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql'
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

  @Query(() => Post)
  async getPostById(@Args() { id }: PostIdArgs) {
    return this.getPostUseCase.execute({ id })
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

  @ResolveField()
  author(@Parent() post: Post) {
    return this.getAuthorUseCase.execute({ id: post.authorId })
  }
}
