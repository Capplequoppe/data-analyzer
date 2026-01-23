import { ValueObject } from '@domain/shared';

import { ColumnName, InvalidColumnNameError } from './ColumnName';
import { DataType } from './DataType';

interface ColumnProps {
  name: ColumnName;
  dataType: DataType;
  nullable: boolean;
  description: string | null;
  displayName: string;
}

/**
 * Properties for creating a new Column
 */
export interface CreateColumnProps {
  name: string;
  dataType: DataType;
  nullable?: boolean;
  description?: string | null;
  displayName?: string;
}

/**
 * Column value object.
 * Represents a column definition within a table.
 * Immutable - use with* methods to create modified copies.
 */
export class Column extends ValueObject<ColumnProps> {
  private constructor(props: ColumnProps) {
    super(props);
  }

  // Accessors

  get name(): ColumnName {
    return this.props.name;
  }

  get dataType(): DataType {
    return this.props.dataType;
  }

  get nullable(): boolean {
    return this.props.nullable;
  }

  get description(): string | null {
    return this.props.description;
  }

  get displayName(): string {
    return this.props.displayName;
  }

  // Factory methods

  /**
   * Create a new Column
   * @throws InvalidColumnNameError if the name is invalid
   */
  static create(props: CreateColumnProps): Column {
    const columnName = ColumnName.create(props.name);

    return new Column({
      name: columnName,
      dataType: props.dataType,
      nullable: props.nullable ?? true,
      description: props.description ?? null,
      displayName: props.displayName ?? columnName.displayName,
    });
  }

  /**
   * Reconstitute a Column from persistence
   */
  static reconstitute(props: {
    name: string;
    dataType: DataType;
    nullable: boolean;
    description: string | null;
    displayName: string;
  }): Column {
    return new Column({
      name: ColumnName.fromPersistence(props.name),
      dataType: props.dataType,
      nullable: props.nullable,
      description: props.description,
      displayName: props.displayName,
    });
  }

  // Immutable update methods

  /**
   * Create a new Column with a different data type
   */
  withType(newType: DataType): Column {
    return new Column({
      ...this.props,
      dataType: newType,
    });
  }

  /**
   * Create a new Column with a different description
   */
  withDescription(description: string | null): Column {
    return new Column({
      ...this.props,
      description,
    });
  }

  /**
   * Create a new Column with a different display name
   */
  withDisplayName(displayName: string): Column {
    return new Column({
      ...this.props,
      displayName,
    });
  }

  /**
   * Create a new Column with different nullable setting
   */
  withNullable(nullable: boolean): Column {
    return new Column({
      ...this.props,
      nullable,
    });
  }

  // Validation

  /**
   * Check if a value can be accepted by this column based on its type
   */
  canAccept(value: unknown): boolean {
    // Null/undefined check
    if (value === null || value === undefined) {
      return this.nullable;
    }

    switch (this.dataType) {
      case DataType.TEXT:
        return typeof value === 'string';

      case DataType.INTEGER:
        return typeof value === 'number' && Number.isInteger(value);

      case DataType.DECIMAL:
        return typeof value === 'number' && !Number.isNaN(value);

      case DataType.BOOLEAN:
        return typeof value === 'boolean';

      case DataType.DATE:
      case DataType.TIMESTAMP:
        return value instanceof Date && !Number.isNaN(value.getTime());

      default:
        return false;
    }
  }

  // Equality

  protected getEqualityComponents(): unknown[] {
    return [
      this.props.name,
      this.props.dataType,
      this.props.nullable,
      this.props.description,
      this.props.displayName,
    ];
  }

  /**
   * Serialize to plain object for persistence
   */
  toJSON(): {
    name: string;
    dataType: DataType;
    nullable: boolean;
    description: string | null;
    displayName: string;
  } {
    return {
      name: this.name.value,
      dataType: this.dataType,
      nullable: this.nullable,
      description: this.description,
      displayName: this.displayName,
    };
  }
}

// Re-export for convenience
export { InvalidColumnNameError };
