import { Test, TestingModule } from '@nestjs/testing'
import { AppResolver } from './app.resolver'

describe('AppResolver', () => {
  let appResolver: AppResolver

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      providers: [AppResolver],
    }).compile()

    appResolver = app.get<AppResolver>(AppResolver)
  })

  describe('hello', () => {
    it('should return "Olá Dev!"', () => {
      expect(appResolver.hello()).toBe('Olá Dev!')
    })
  })
})
