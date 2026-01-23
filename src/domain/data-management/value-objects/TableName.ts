import { ValueObject } from '@domain/shared';

// SQL-safe naming pattern: starts with letter, followed by letters, numbers, or underscores
const TABLE_NAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]*$/;
const MIN_TABLE_NAME_LENGTH = 1;
const MAX_TABLE_NAME_LENGTH = 64;

interface TableNameProps {
  value: string;
}

/**
 * Error thrown when a table name is invalid
 */
export class InvalidTableNameError extends Error {
  constructor(name: string, reason: string) {
    super(`Invalid table name '${name}': ${reason}`);
    this.name = 'InvalidTableNameError';
  }
}

/**
 * TableName value object.
 * Represents a SQL-safe table name with validation.
 */
export class TableName extends ValueObject<TableNameProps> {
  private constructor(props: TableNameProps) {
    super(props);
  }

  /**
   * Get the raw table name value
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
   * Create a TableName from a string
   * @throws InvalidTableNameError if the name is invalid
   */
  static create(name: string): TableName {
    const trimmed = name.trim();

    if (!trimmed || trimmed.length === 0) {
      throw new InvalidTableNameError(name, 'cannot be empty');
    }

    if (trimmed.length < MIN_TABLE_NAME_LENGTH) {
      throw new InvalidTableNameError(
        name,
        `must be at least ${MIN_TABLE_NAME_LENGTH} character(s)`
      );
    }

    if (trimmed.length > MAX_TABLE_NAME_LENGTH) {
      throw new InvalidTableNameError(name, `must be at most ${MAX_TABLE_NAME_LENGTH} characters`);
    }

    if (!TABLE_NAME_PATTERN.test(trimmed)) {
      throw new InvalidTableNameError(
        name,
        'must start with a letter and contain only letters, numbers, and underscores'
      );
    }

    return new TableName({ value: trimmed });
  }

  /**
   * Create a TableName from an existing value (for reconstitution from persistence)
   */
  static fromPersistence(name: string): TableName {
    try {
      return TableName.create(name);
    } catch {
      throw new Error(`Corrupted table name in persistence: '${name}'`);
    }
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.value];
  }

  toString(): string {
    return this.props.value;
  }
}
