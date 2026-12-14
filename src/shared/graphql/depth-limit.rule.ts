import {
  ASTVisitor,
  GraphQLError,
  Kind,
  OperationDefinitionNode,
  SelectionSetNode,
  ValidationContext,
  ValidationRule,
} from 'graphql'

export function depthLimit(maxDepth: number): ValidationRule {
  return (context: ValidationContext): ASTVisitor => ({
    OperationDefinition(operation: OperationDefinitionNode) {
      const depth = selectionSetDepth(context, operation.selectionSet, 0)
      if (depth > maxDepth) {
        const name = operation.name?.value ?? 'anonymous'
        context.reportError(
          new GraphQLError(
            `'${name}' exceeds the maximum query depth of ${maxDepth} (depth ${depth}).`,
            { nodes: [operation] },
          ),
        )
      }
    },
  })
}

function selectionSetDepth(
  context: ValidationContext,
  selectionSet: SelectionSetNode,
  depth: number,
  visitedFragments = new Set<string>(),
): number {
  let max = depth
  for (const selection of selectionSet.selections) {
    if (selection.kind === Kind.FIELD) {
      if (selection.name.value.startsWith('__')) {
        continue
      }
      const fieldDepth = selection.selectionSet
        ? selectionSetDepth(
            context,
            selection.selectionSet,
            depth + 1,
            visitedFragments,
          )
        : depth + 1
      max = Math.max(max, fieldDepth)
    } else if (selection.kind === Kind.INLINE_FRAGMENT) {
      max = Math.max(
        max,
        selectionSetDepth(
          context,
          selection.selectionSet,
          depth,
          visitedFragments,
        ),
      )
    } else {
      const fragmentName = selection.name.value
      const fragment = context.getFragment(fragmentName)
      if (fragment && !visitedFragments.has(fragmentName)) {
        max = Math.max(
          max,
          selectionSetDepth(
            context,
            fragment.selectionSet,
            depth,
            new Set([...visitedFragments, fragmentName]),
          ),
        )
      }
    }
  }
  return max
}
