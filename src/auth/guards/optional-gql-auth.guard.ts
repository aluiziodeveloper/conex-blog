import { ExecutionContext, Injectable } from '@nestjs/common'
import { GqlExecutionContext } from '@nestjs/graphql'
import { GqlAuthGuard } from './gql-auth.guard'

/**
 * For operations open to everyone whose result depends on who asks (RN07).
 * Without an Authorization header the request goes on as anonymous
 * (`req.author` stays undefined). A header that is present must carry a
 * valid Bearer token: otherwise the GqlAuthGuard refuses it (UNAUTHENTICATED).
 */
@Injectable()
export class OptionalGqlAuthGuard extends GqlAuthGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { req } = GqlExecutionContext.create(context).getContext()
    if (req?.author || !req?.headers?.authorization) {
      return true
    }
    return super.canActivate(context)
  }
}
