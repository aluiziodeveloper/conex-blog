import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { GqlExecutionContext } from '@nestjs/graphql'
import { JwtService } from '@nestjs/jwt'

export type AuthenticatedAuthor = {
  id: string
  email: string
}

@Injectable()
export class GqlAuthGuard implements CanActivate {
  constructor(@Inject(JwtService) private jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { req } = GqlExecutionContext.create(context).getContext()
    const token = this.extractToken(req?.headers?.authorization)
    if (!token) {
      throw new UnauthorizedException()
    }
    try {
      const payload = await this.jwtService.verifyAsync(token)
      req.author = { id: payload.sub, email: payload.email }
    } catch {
      throw new UnauthorizedException()
    }
    return true
  }

  private extractToken(header?: string): string | undefined {
    const [type, token] = header?.split(' ') ?? []
    return type === 'Bearer' ? token : undefined
  }
}
