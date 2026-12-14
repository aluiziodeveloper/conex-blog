import { ArgsType, Field, Int } from '@nestjs/graphql'
import { IsEnum, IsOptional, IsString, Min } from 'class-validator'
import { SortDirection } from '@/shared/graphql/sort-direction.enum'

@ArgsType()
export class SearchParamsArgs {
  @Min(1)
  @IsOptional()
  @Field(() => Int, { nullable: true })
  page?: number

  @Min(1)
  @IsOptional()
  @Field(() => Int, { nullable: true })
  perPage?: number

  @IsString()
  @IsOptional()
  @Field({ nullable: true })
  sort?: string

  @IsEnum(SortDirection)
  @IsOptional()
  @Field(() => SortDirection, { nullable: true })
  sortDir?: SortDirection

  @IsString()
  @IsOptional()
  @Field({ nullable: true })
  filter?: string
}
