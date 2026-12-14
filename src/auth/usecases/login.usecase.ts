import { JwtService } from '@nestjs/jwt'
import { AuthorsPrismaRepository } from '@/authors/repositories/authors-prisma.repository'
import { HashProvider } from '@/shared/providers/hash.provider'
import { InvalidCredentialsError } from '@/shared/errors/invalid-credentials-error'

export namespace LoginUseCase {
  export type Input = {
    email: string
    password: string
  }

  export type Output = {
    accessToken: string
  }

  export class UseCase {
    constructor(
      private authorsRepository: AuthorsPrismaRepository,
      private hashProvider: HashProvider,
      private jwtService: JwtService,
    ) {}

    async execute(input: Input): Promise<Output> {
      const { email, password } = input
      const author = email
        ? await this.authorsRepository.findCredentialsByEmail(email)
        : null
      const passwordMatches =
        !!author &&
        !!password &&
        (await this.hashProvider.compare(password, author.password))
      if (!passwordMatches) {
        throw new InvalidCredentialsError()
      }

      const accessToken = await this.jwtService.signAsync({
        sub: author.id,
        email: author.email,
      })
      return { accessToken }
    }
  }
}
