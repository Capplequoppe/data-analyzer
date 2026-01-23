/**
 * Branded types for type-safe entity identifiers.
 * This prevents accidentally passing one type of ID where another is expected.
 */

// UUID v4 regex pattern for validation
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Generate a UUID v4
 */
function generateUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Brand symbols for each ID type
declare const TableIdBrand: unique symbol;
declare const QueryIdBrand: unique symbol;
declare const ChartIdBrand: unique symbol;
declare const DashboardIdBrand: unique symbol;
declare const RelationshipIdBrand: unique symbol;

/**
 * Branded type for Table entity IDs
 */
export type TableId = string & { readonly [TableIdBrand]: never };

/**
 * Branded type for Query entity IDs
 */
export type QueryId = string & { readonly [QueryIdBrand]: never };

/**
 * Branded type for Chart entity IDs
 */
export type ChartId = string & { readonly [ChartIdBrand]: never };

/**
 * Branded type for Dashboard entity IDs
 */
export type DashboardId = string & { readonly [DashboardIdBrand]: never };

/**
 * Branded type for Relationship entity IDs
 */
export type RelationshipId = string & { readonly [RelationshipIdBrand]: never };

/**
 * Create a TableId from an optional value.
 * If no value is provided, generates a new UUID.
 */
export function createTableId(value?: string): TableId {
  const id = value ?? generateUuid();
  if (value && !UUID_PATTERN.test(value)) {
    throw new Error(`Invalid TableId format: ${value}`);
  }
  return id as TableId;
}

/**
 * Create a QueryId from an optional value.
 */
export function createQueryId(value?: string): QueryId {
  const id = value ?? generateUuid();
  if (value && !UUID_PATTERN.test(value)) {
    throw new Error(`Invalid QueryId format: ${value}`);
  }
  return id as QueryId;
}

/**
 * Create a ChartId from an optional value.
 */
export function createChartId(value?: string): ChartId {
  const id = value ?? generateUuid();
  if (value && !UUID_PATTERN.test(value)) {
    throw new Error(`Invalid ChartId format: ${value}`);
  }
  return id as ChartId;
}

/**
 * Create a DashboardId from an optional value.
 */
export function createDashboardId(value?: string): DashboardId {
  const id = value ?? generateUuid();
  if (value && !UUID_PATTERN.test(value)) {
    throw new Error(`Invalid DashboardId format: ${value}`);
  }
  return id as DashboardId;
}

/**
 * Create a RelationshipId from an optional value.
 */
export function createRelationshipId(value?: string): RelationshipId {
  const id = value ?? generateUuid();
  if (value && !UUID_PATTERN.test(value)) {
    throw new Error(`Invalid RelationshipId format: ${value}`);
  }
  return id as RelationshipId;
}

/**
 * Type guard to check if a string is a valid UUID format
 */
export function isValidUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
