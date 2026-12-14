import { ExecutionContext, UnauthorizedException } from '@nestjs/common'
import { GqlExecutionContext } from '@nestjs/graphql'
import { JwtService } from '@nestjs/jwt'
import { GqlAuthGuard } from './gql-auth.guard'

describe('GqlAuthGuard', () => {
  const jwtService = new JwtService({ secret: 'test-secret' })
  let guard: GqlAuthGuard
  let req: any

  beforeEach(() => {
    guard = new GqlAuthGuard(jwtService)
    req = { headers: {} }
    jest
      .spyOn(GqlExecutionContext, 'create')
      .mockReturnValue({ getContext: () => ({ req }) } as any)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const context = {} as ExecutionContext

  test('should refuse a request without a token', async () => {
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
  })

  test('should refuse an invalid token', async () => {
    req.headers.authorization = 'Bearer invalid.token.value'

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
  })

  test('should refuse a token that is not a Bearer token', async () => {
    const token = await jwtService.signAsync({ sub: 'author-id' })
    req.headers.authorization = `Basic ${token}`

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
