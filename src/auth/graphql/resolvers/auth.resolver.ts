import { Args, Mutation, Resolver } from '@nestjs/graphql'
import { Inject } from '@nestjs/common'
import { LoginUseCase } from '@/auth/usecases/login.usecase'
import { AuthPayload } from '../models/auth-payload'
import { LoginArgs } from '../args/login.args'

@Resolver()
export class AuthResolver {
  @Inject(LoginUseCase.UseCase)
  private loginUseCase: LoginUseCase.UseCase

  @Mutation(() => AuthPayload)
  async login(@Args() { email, password }: LoginArgs) {
    return this.loginUseCase.execute({ email, password })
  }
}
