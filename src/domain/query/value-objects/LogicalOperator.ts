/**
 * Logical operators for combining filters
 */
export enum LogicalOperator {
  AND = 'AND',
  OR = 'OR',
}

/**
 * Get the display label for a logical operator
 */
export function getLogicalOperatorLabel(operator: LogicalOperator): string {
  switch (operator) {
    case LogicalOperator.AND:
      return 'All match (AND)';
    case LogicalOperator.OR:
      return 'Any match (OR)';
    default:
      return operator;
  }
}

/**
 * Get all logical operators
 */
export function getAllLogicalOperators(): LogicalOperator[] {
  return Object.values(LogicalOperator);
}
