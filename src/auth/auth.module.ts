import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { JwtModule, JwtService } from '@nestjs/jwt'
import { DatabaseModule } from '@/database/database.module'
import { PrismaService } from '@/database/prisma/prisma.service'
import { AuthorsPrismaRepository } from '@/authors/repositories/authors-prisma.repository'
import { HashProvider } from '@/shared/providers/hash.provider'
import { AuthResolver } from './graphql/resolvers/auth.resolver'
import { LoginUseCase } from './usecases/login.usecase'

@Module({
  imports: [
    DatabaseModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: config.get('JWT_EXPIRES_IN', '1d'),
        },
      }),
    }),
  ],
  providers: [
    AuthResolver,
    {
      provide: 'PrismaService',
      useClass: PrismaService,
    },
    {
      provide: 'AuthorsRepository',
      useFactory: (prisma: PrismaService) => {
        return new AuthorsPrismaRepository(prisma)
      },
      inject: ['PrismaService'],
    },
    {
      provide: 'HashProvider',
      useClass: HashProvider,
    },
    {
      provide: LoginUseCase.UseCase,
      useFactory: (
        authorsRepository: AuthorsPrismaRepository,
        hashProvider: HashProvider,
        jwtService: JwtService,
      ) => {
        return new LoginUseCase.UseCase(
          authorsRepository,
          hashProvider,
          jwtService,
        )
      },
      inject: ['AuthorsRepository', 'HashProvider', JwtService],
    },
  ],
  exports: [JwtModule],
})
export class AuthModule {}
