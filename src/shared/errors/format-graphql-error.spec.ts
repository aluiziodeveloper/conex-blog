import { GraphQLError, GraphQLFormattedError } from 'graphql'
import { NotFoundError } from './not-found-error'
import { ConflictError } from './conflict-error'
import { BadRequestError } from './bad-request-error'
import { InvalidCredentialsError } from './invalid-credentials-error'
import { ForbiddenError } from './forbidden-error'
import { formatGraphQLError } from './format-graphql-error'

function resolverError(originalError: Error): GraphQLError {
  return new GraphQLError(originalError.message, {
    path: ['field'],
    originalError,
  })
}

const formatted: GraphQLFormattedError = {
  message: 'any message',
  locations: [{ line: 1, column: 3 }],
  path: ['field'],
  extensions: { code: 'INTERNAL_SERVER_ERROR', stacktrace: ['at x'] },
}

describe('formatGraphQLError', () => {
  test.each([
    [new NotFoundError('Author not found'), 'NOT_FOUND'],
    [new ConflictError('Email already used'), 'CONFLICT'],
    [new BadRequestError('Input data not provided'), 'BAD_USER_INPUT'],
    [new InvalidCredentialsError(), 'UNAUTHENTICATED'],
    [new ForbiddenError('Not the author'), 'FORBIDDEN'],
  ])('should map %p to the code %s', (error, code) => {
    const result = formatGraphQLError(formatted, resolverError(error))

    expect(result).toEqual({
      message: error.message,
      locations: formatted.locations,
      path: formatted.path,
      extensions: { code },
    })
  })

  test('should hide the message of an unexpected error', () => {
    const result = formatGraphQLError(
      formatted,
      resolverError(new Error('connection refused at 10.0.0.1')),
    )

    expect(result).toEqual({
      message: 'Internal server error',
      locations: formatted.locations,
      path: formatted.path,
      extensions: { code: 'INTERNAL_SERVER_ERROR' },
    })
  })

  test('should keep an error that already has a public code', () => {
    const validation: GraphQLFormattedError = {
      message: 'Cannot query field "x" on type "Query".',
      extensions: { code: 'GRAPHQL_VALIDATION_FAILED' },
    }

    const result = formatGraphQLError(
      validation,
      new GraphQLError(validation.message),
    )

    expect(result).toBe(validation)
  })
})
