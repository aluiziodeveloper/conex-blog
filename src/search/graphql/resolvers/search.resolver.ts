import { Inject } from '@nestjs/common'
import { Args, Query, Resolver } from '@nestjs/graphql'
import { GlobalSearchUseCase } from '@/search/usecases/global-search.usecase'
import { SearchResult } from '../models/search-result'
import { SearchTermArgs } from '../args/search-term.args'

@Resolver()
export class SearchResolver {
  @Inject(GlobalSearchUseCase.UseCase)
  private globalSearchUseCase: GlobalSearchUseCase.UseCase

  @Query(() => [SearchResult])
  async search(@Args() { term }: SearchTermArgs) {
    return this.globalSearchUseCase.execute({ term })
  }
}
