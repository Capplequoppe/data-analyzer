/**
 * SafeIdentifier - A branded type for validated SQL identifiers
 *
 * This type prevents SQL injection by ensuring only validated identifiers
 * can be used in SQL generation.
 */

declare const SafeIdentifierBrand: unique symbol;

/**
 * A string that has been validated as a safe SQL identifier.
 * Can only be created through the createSafeIdentifier function.
 */
export type SafeIdentifier = string & { readonly [SafeIdentifierBrand]: never };

/**
 * Validation regex: starts with letter or underscore, contains only letters, numbers, and underscores
 */
const IDENTIFIER_PATTERN = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

/**
 * Error thrown when an invalid identifier is provided
 */
export class InvalidIdentifierError extends Error {
  constructor(value: string) {
    super(
      `Invalid SQL identifier: '${value}'. Identifiers must start with a letter or underscore and contain only letters, numbers, and underscores.`
    );
    this.name = 'InvalidIdentifierError';
  }
}

/**
 * Validate and create a SafeIdentifier from a string.
 * @throws InvalidIdentifierError if the value is not a valid identifier
 */
export function createSafeIdentifier(value: string): SafeIdentifier {
  if (!value || value.trim().length === 0) {
    throw new InvalidIdentifierError(value);
  }

  const trimmed = value.trim();

  if (!IDENTIFIER_PATTERN.test(trimmed)) {
    throw new InvalidIdentifierError(trimmed);
  }

  return trimmed as SafeIdentifier;
}

/**
 * Try to create a SafeIdentifier, returning null if invalid
 */
export function trySafeIdentifier(value: string): SafeIdentifier | null {
  try {
    return createSafeIdentifier(value);
  } catch {
    return null;
  }
}

/**
 * Check if a string is a valid identifier
 */
export function isValidIdentifier(value: string): boolean {
  return IDENTIFIER_PATTERN.test(value.trim());
}

/**
 * Escape a SafeIdentifier for SQL (double-quote escaping)
 * This is the only function that should be used to include identifiers in SQL strings.
 */
export function escapeIdentifier(identifier: SafeIdentifier): string {
  // Double quotes for identifier escaping in SQL
  // Also escape any internal double quotes by doubling them
  return `"${identifier.replace(/"/g, '""')}"`;
}
