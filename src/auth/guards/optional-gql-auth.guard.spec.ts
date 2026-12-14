import { ExecutionContext, UnauthorizedException } from '@nestjs/common'
import { GqlExecutionContext } from '@nestjs/graphql'
import { JwtService } from '@nestjs/jwt'
import { OptionalGqlAuthGuard } from './optional-gql-auth.guard'

describe('OptionalGqlAuthGuard', () => {
  const jwtService = new JwtService({ secret: 'test-secret' })
  let guard: OptionalGqlAuthGuard
  let req: any

  beforeEach(() => {
    guard = new OptionalGqlAuthGuard(jwtService)
    req = { headers: {} }
    jest
      .spyOn(GqlExecutionContext, 'create')
      .mockReturnValue({ getContext: () => ({ req }) } as any)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const context = {} as ExecutionContext

  test('should let an anonymous request through without an author', async () => {
    await expect(guard.canActivate(context)).resolves.toBe(true)
    expect(req.author).toBeUndefined()
  })

  test('should let a request without req through (WebSocket)', async () => {
    req = undefined

    await expect(guard.canActivate(context)).resolves.toBe(true)
  })

  test('should still refuse an invalid token', async () => {
    req.headers.authorization = 'Bearer invalid.token.value'

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
  })

  test('should put the author of a valid token in the request', async () => {
    const token = await jwtService.signAsync({
      sub: 'author-id',
      email: 'a@a.com',
    })
    req.headers.authorization = `Bearer ${token}`

    await expect(guard.canActivate(context)).resolves.toBe(true)
    expect(req.author).toEqual({ id: 'author-id', email: 'a@a.com' })
  })
})
