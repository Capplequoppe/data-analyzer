/**
 * JoinType represents the type of SQL join operation.
 */

export enum JoinType {
  INNER = 'INNER',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
}

/**
 * Get the display name for a join type
 */
export function getJoinTypeDisplayName(type: JoinType): string {
  switch (type) {
    case JoinType.INNER:
      return 'Inner Join';
    case JoinType.LEFT:
      return 'Left Join';
    case JoinType.RIGHT:
      return 'Right Join';
    default:
      return type;
  }
}

/**
 * Get all available join types
 */
export function getAllJoinTypes(): JoinType[] {
  return Object.values(JoinType);
}
