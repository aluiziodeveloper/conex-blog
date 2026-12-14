import { INestApplication } from '@nestjs/common'
import request from 'supertest'

export async function createAuthorAndLogin(
  app: INestApplication,
  email: string,
  password = '12345678',
): Promise<{ id: string; accessToken: string }> {
  const created = await request(app.getHttpServer())
    .post('/graphql')
    .send({
      query: `mutation ($data: CreateAuthorInput!) {
        createAuthor(data: $data) { id }
      }`,
      variables: { data: { name: email, email, password } },
    })
  const logged = await request(app.getHttpServer())
    .post('/graphql')
    .send({
      query: `mutation ($email: String!, $password: String!) {
        login(email: $email, password: $password) { accessToken }
      }`,
      variables: { email, password },
    })
  return {
    id: created.body.data.createAuthor.id,
    accessToken: logged.body.data.login.accessToken,
  }
}
