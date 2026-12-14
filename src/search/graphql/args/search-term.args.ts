import { ArgsType, Field } from '@nestjs/graphql'
import { IsNotEmpty, IsString } from 'class-validator'

@ArgsType()
export class SearchTermArgs {
  @IsString()
  @IsNotEmpty()
  @Field()
  term: string
}
