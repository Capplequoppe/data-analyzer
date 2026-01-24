import { TableId } from '@domain/shared/branded-types';
import { ValueObject } from '@domain/shared/ValueObject';

/**
 * Properties for ColumnReference value object
 */
interface ColumnReferenceProps {
  tableId: TableId;
  tableAlias: string | null;
  columnName: string;
}

/**
 * ColumnReference value object
 *
 * Represents a reference to a column in a specific table.
 * Used throughout the query builder to identify which columns to select,
 * filter, aggregate, or group by.
 */
export class ColumnReference extends ValueObject<ColumnReferenceProps> {
  private constructor(props: ColumnReferenceProps) {
    super(props);
  }

  get tableId(): TableId {
    return this.props.tableId;
  }

  get tableAlias(): string | null {
    return this.props.tableAlias;
  }

  get columnName(): string {
    return this.props.columnName;
  }

  /**
   * Create a new ColumnReference
   */
  static create(tableId: TableId, columnName: string, tableAlias?: string | null): ColumnReference {
    if (!columnName || columnName.trim().length === 0) {
      throw new Error('Column name cannot be empty');
    }
    return new ColumnReference({
      tableId,
      tableAlias: tableAlias?.trim() || null,
      columnName: columnName.trim(),
    });
  }

  /**
   * Get the qualified column name for SQL generation
   * e.g., "c.country" or "customers.country"
   */
  toQualifiedName(tableName?: string): string {
    const prefix = this.props.tableAlias ?? tableName;
    if (prefix) {
      return `${prefix}.${this.props.columnName}`;
    }
    return this.props.columnName;
  }

  /**
   * Create a ColumnReference with a table alias
   */
  withTableAlias(alias: string): ColumnReference {
    return new ColumnReference({
      ...this.props,
      tableAlias: alias.trim(),
    });
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.tableId, this.props.tableAlias, this.props.columnName];
  }

  /**
   * Serialize to plain object
   */
  toJSON(): { tableId: string; tableAlias: string | null; columnName: string } {
    return {
      tableId: this.props.tableId,
      tableAlias: this.props.tableAlias,
      columnName: this.props.columnName,
    };
  }
}
