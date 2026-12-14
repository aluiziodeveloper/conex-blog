import { ArgsType, Field } from '@nestjs/graphql'
import { IsEmail, IsNotEmpty, IsString } from 'class-validator'

@ArgsType()
export class LoginArgs {
  @IsEmail()
  @Field()
  email: string

  @IsString()
  @IsNotEmpty()
  @Field()
  password: string
}
