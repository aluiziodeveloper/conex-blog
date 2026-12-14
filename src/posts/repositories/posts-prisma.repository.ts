import { PrismaService } from '@/database/prisma/prisma.service'
import { Post } from '../graphql/models/post'
import { PostsRepository } from '../interfaces/posts.repository'
import { NotFoundError } from '@/shared/errors/not-found-error'

export class PostsPrismaRepository implements PostsRepository {
  constructor(private prismaService: PrismaService) {}

  async create(data: Omit<Post, 'id' | 'createdAt' | 'author'>): Promise<Post> {
    const post = await this.prismaService.post.create({ data })
    return post
  }

  async update(postParam: Post): Promise<Post> {
    await this.get(postParam.id)
    const post = await this.prismaService.post.update({
      data: postParam as any,
      where: {
        id: postParam.id,
      },
    })
    return post
  }

  async findById(id: string): Promise<Post> {
    return this.get(id)
  }

  async findBySlug(slug: string): Promise<Post> {
    const post = await this.prismaService.post.findUnique({
      where: { slug },
    })
    return post
  }

  async findByAuthorId(authorId: string): Promise<Post[]> {
    return this.prismaService.post.findMany({
      where: { authorId },
      orderBy: { createdAt: 'asc' },
    })
  }

  async findManyByAuthorIds(
    authorIds: string[],
    draftsOf: string[] = [],
  ): Promise<Post[]> {
    return this.prismaService.post.findMany({
      where: {
        authorId: { in: authorIds },
        OR: [{ published: true }, { authorId: { in: draftsOf } }],
      },
      orderBy: { createdAt: 'asc' },
    })
  }

  async findPublishedByTitle(term: string): Promise<Post[]> {
    return this.prismaService.post.findMany({
      where: {
        published: true,
        title: { contains: term, mode: 'insensitive' },
      },
      orderBy: { createdAt: 'desc' },
      take: 15,
    })
  }

  async get(id: string): Promise<Post> {
    const post = await this.prismaService.post.findUnique({
      where: { id },
    })
    if (!post) {
      throw new NotFoundError(`Post not found using ID ${id}`)
    }
    return post
  }
}
