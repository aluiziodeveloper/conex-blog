import { Module } from '@nestjs/common'
import { AppService } from './app.service'
import { ConfigModule } from '@nestjs/config'
import { DatabaseModule } from './database/database.module'
import { GraphQLModule } from '@nestjs/graphql'
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo'
import path from 'node:path'
import { AppResolver } from './app.resolver'
import { AuthorsModule } from './authors/authors.module'
import { PostsModule } from './posts/posts.module'
import { PostsLoader } from './posts/loaders/posts.loader'
import { AuthModule } from './auth/auth.module'
import { SearchModule } from './search/search.module'
import { formatGraphQLError } from './shared/errors/format-graphql-error'

@Module({
  imports: [
    ConfigModule.forRoot(),
    DatabaseModule,
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      imports: [PostsModule],
      inject: ['PostsLoaderFactory'],
      useFactory: (createPostsLoader: () => PostsLoader) => ({
        autoSchemaFile: path.resolve(process.cwd(), 'src/schema.gql'),
        graphiql: true,
        subscriptions: {
          'graphql-ws': true,
        },
        context: ({ req }) => ({ req, postsLoader: createPostsLoader() }),
        formatError: formatGraphQLError,
      }),
    }),
    AuthorsModule,
    PostsModule,
    AuthModule,
    SearchModule,
  ],
  providers: [AppService, AppResolver],
})
export class AppModule {}
