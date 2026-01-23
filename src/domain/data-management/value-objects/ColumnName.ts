import { ValueObject, Guard } from '@domain/shared';

// SQL-safe naming pattern: starts with letter, followed by letters, numbers, or underscores
const COLUMN_NAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]*$/;
const MAX_COLUMN_NAME_LENGTH = 64;

interface ColumnNameProps {
  value: string;
}

/**
 * Error thrown when a column name is invalid
 */
export class InvalidColumnNameError extends Error {
  constructor(name: string, reason: string) {
    super(`Invalid column name '${name}': ${reason}`);
    this.name = 'InvalidColumnNameError';
  }
}

/**
 * ColumnName value object.
 * Represents a SQL-safe column name with validation.
 * Equality is case-insensitive (SQL convention).
 */
export class ColumnName extends ValueObject<ColumnNameProps> {
  private constructor(props: ColumnNameProps) {
    super(props);
  }

  /**
   * Get the raw column name value
   */
  get value(): string {
    return this.props.value;
  }

  /**
   * Get a display-friendly version of the name
   * Converts underscores to spaces and title-cases words
   */
  get displayName(): string {
    return this.props.value.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
  }

  /**
   * Create a ColumnName from a string
   * @throws InvalidColumnNameError if the name is invalid
   */
  static create(name: string): ColumnName {
    const trimmed = name.trim();

    Guard.againstEmpty(trimmed, 'column name');

    if (trimmed.length > MAX_COLUMN_NAME_LENGTH) {
      throw new InvalidColumnNameError(
        name,
        `must be at most ${MAX_COLUMN_NAME_LENGTH} characters`
      );
    }

    if (!COLUMN_NAME_PATTERN.test(trimmed)) {
      throw new InvalidColumnNameError(
        name,
        'must start with a letter and contain only letters, numbers, and underscores'
      );
    }

    return new ColumnName({ value: trimmed });
  }

  /**
   * Create a ColumnName from an existing value (for reconstitution from persistence)
   * Still validates but provides clearer error messages for corrupted data
   */
  static fromPersistence(name: string): ColumnName {
    try {
      return ColumnName.create(name);
    } catch {
      throw new Error(`Corrupted column name in persistence: '${name}'`);
    }
  }

  /**
   * Case-insensitive equality (SQL convention)
   */
  protected getEqualityComponents(): unknown[] {
    return [this.props.value.toLowerCase()];
  }

  toString(): string {
    return this.props.value;
  }
}
