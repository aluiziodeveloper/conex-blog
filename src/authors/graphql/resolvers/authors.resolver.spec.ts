import { Test, TestingModule } from '@nestjs/testing'
import { AuthorsResolver } from './authors.resolver'
import { ListAuthorsUsecase } from '@/authors/usecases/list-authors.usecase'
import { CreateAuthorUsecase } from '@/authors/usecases/create-author.usecase'
import { GetAuthorUsecase } from '@/authors/usecases/get-author.usecase'
import { UpdateAuthorUsecase } from '@/authors/usecases/update-author.usecase'
import { DeleteAuthorUsecase } from '@/authors/usecases/delete-author.usecase'
import { JwtService } from '@nestjs/jwt'

describe('AuthorsResolver', () => {
  let resolver: AuthorsResolver

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthorsResolver,
        { provide: ListAuthorsUsecase.Usecase, useValue: {} },
        { provide: CreateAuthorUsecase.Usecase, useValue: {} },
        { provide: GetAuthorUsecase.Usecase, useValue: {} },
        { provide: UpdateAuthorUsecase.Usecase, useValue: {} },
        { provide: DeleteAuthorUsecase.Usecase, useValue: {} },
        { provide: JwtService, useValue: {} },
      ],
    }).compile()

    resolver = module.get<AuthorsResolver>(AuthorsResolver)
  })

  it('should be defined', () => {
    expect(resolver).toBeDefined()
  })
})
