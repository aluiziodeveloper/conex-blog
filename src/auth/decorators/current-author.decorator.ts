import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import { GqlExecutionContext } from '@nestjs/graphql'
import { AuthenticatedAuthor } from '../guards/gql-auth.guard'

export const CurrentAuthor = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedAuthor =>
    GqlExecutionContext.create(context).getContext().req?.author,
)
