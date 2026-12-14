import { unwrapResolverError } from '@apollo/server/errors'
import { GraphQLFormattedError } from 'graphql'
import { BadRequestError } from './bad-request-error'
import { ConflictError } from './conflict-error'
import { ForbiddenError } from './forbidden-error'
import { InvalidCredentialsError } from './invalid-credentials-error'
import { NotFoundError } from './not-found-error'

const errorCodes: [new (...args: any[]) => Error, string][] = [
  [NotFoundError, 'NOT_FOUND'],
  [ConflictError, 'CONFLICT'],
  [BadRequestError, 'BAD_USER_INPUT'],
  [InvalidCredentialsError, 'UNAUTHENTICATED'],
  [ForbiddenError, 'FORBIDDEN'],
]

export function formatGraphQLError(
  formattedError: GraphQLFormattedError,
  error: unknown,
): GraphQLFormattedError {
  const { locations, path } = formattedError
  const originalError = unwrapResolverError(error)

  const mapped = errorCodes.find(
    ([ErrorClass]) => originalError instanceof ErrorClass,
  )
  if (mapped) {
    const message = (originalError as Error).message
    return { message, locations, path, extensions: { code: mapped[1] } }
  }

  if (formattedError.extensions?.code === 'INTERNAL_SERVER_ERROR') {
    return {
      message: 'Internal server error',
      locations,
      path,
      extensions: { code: 'INTERNAL_SERVER_ERROR' },
    }
  }

  return formattedError
}
