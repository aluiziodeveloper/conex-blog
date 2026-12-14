import { Field, InputType } from '@nestjs/graphql'
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator'

@InputType()
export class CreateAuthorInput {
  @IsString()
  @IsNotEmpty()
  @Field()
  name: string

  @IsString()
  @IsEmail()
  @IsNotEmpty()
  @Field()
  email: string

  @IsString()
  @MinLength(8)
  @Field()
  password: string
}
