import { INestApplication } from '@nestjs/common'
import { execSync } from 'node:child_process'
import { AddressInfo } from 'node:net'
import request from 'supertest'
import { Client, createClient } from 'graphql-ws'
import WebSocket from 'ws'
import { EventEmitter } from 'node:events'
import { PubSub } from 'graphql-subscriptions'
import { createQueryCounter } from './helpers/query-counter'
import { createTestApp } from './helpers/create-test-app'
import { createAuthorAndLogin } from './helpers/auth'

describe('postPublished subscription (e2e)', () => {
  let app: INestApplication
  let client: Client
  const counter = createQueryCounter()
  const { prisma } = counter
  let ana: { id: string; accessToken: string }
  let bia: { id: string; accessToken: string }
  const events = new EventEmitter()

  beforeAll(async () => {
    execSync('npm run prisma:migratetest')
    app = await createTestApp(counter, {
      pubSub: new PubSub({ eventEmitter: events }),
    })
    await app.listen(0)
    const { port } = app.getHttpServer().address() as AddressInfo
    client = createClient({
      url: `ws://localhost:${port}/graphql`,
      webSocketImpl: WebSocket,
    })
  })

  beforeEach(async () => {
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
    ana = await createAuthorAndLogin(app, 'ana@a.com')
    bia = await createAuthorAndLogin(app, 'bia@a.com')
  })

  afterAll(async () => {
    await client.dispose()
    await prisma.post.deleteMany()
    await prisma.author.deleteMany()
    await app.close()
    await prisma.$disconnect()
  })

  async function createAndPublishPost(
    author: { id: string; accessToken: string },
    title: string,
  ) {
    const post = await prisma.post.create({
      data: {
        title,
        slug: title.toLowerCase().replaceAll(' ', '-'),
        content: 'Conteúdo',
        author: { connect: { id: author.id } },
      },
    })
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${author.accessToken}`)
      .send({
        query: `mutation ($id: String!) { publishPost(id: $id) { id } }`,
        variables: { id: post.id },
      })
    expect(response.body.errors).toBeUndefined()
  }

  async function waitForSubscribers(count: number) {
    while (events.listenerCount('postPublished') < count) {
      await new Promise(resolve => setTimeout(resolve, 10))
    }
  }

  function subscribe(authorId?: string) {
    return client.iterate({
      query: `subscription ($authorId: String) {
        postPublished(authorId: $authorId) { title published author { email } }
      }`,
      variables: { authorId },
    })
  }

  test('should notify a published post', async () => {
    const subscription = subscribe()
    const next = subscription.next()
    await waitForSubscribers(1)

    await createAndPublishPost(ana, 'Post da Ana')

    const { value } = await next
    expect(value).toEqual({
      data: {
        postPublished: {
          title: 'Post da Ana',
          published: true,
          author: { email: 'ana@a.com' },
        },
      },
    })
    await subscription.return()
  })

  test('should not notify posts of other authors', async () => {
    const subscription = subscribe(bia.id)
    const next = subscription.next()
    await waitForSubscribers(1)

    await createAndPublishPost(ana, 'Post da Ana')
    await createAndPublishPost(bia, 'Post da Bia')

    const { value } = await next
    expect(value.data.postPublished.title).toBe('Post da Bia')
    await subscription.return()
  })
})
