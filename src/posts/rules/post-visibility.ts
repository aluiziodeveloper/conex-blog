// RN07: a draft (published = false) is visible only to its own author.

export function canSeeDraftsOf(authorId: string, viewerId?: string): boolean {
  return !!viewerId && authorId === viewerId
}

export function isPostVisibleTo(
  post: { authorId: string; published?: boolean },
  viewerId?: string,
): boolean {
  return post.published === true || canSeeDraftsOf(post.authorId, viewerId)
}
