import { TableId } from '@domain/shared/branded-types';
import { ValueObject } from '@domain/shared/ValueObject';

/**
 * Properties for TableReference value object
 */
interface TableReferenceProps {
  tableId: TableId;
  tableName: string;
  alias: string | null;
}

/**
 * TableReference value object
 *
 * Represents a reference to a table in a query, optionally with an alias
 * for use in SQL generation (e.g., "customers AS c").
 */
export class TableReference extends ValueObject<TableReferenceProps> {
  private constructor(props: TableReferenceProps) {
    super(props);
  }

  get tableId(): TableId {
    return this.props.tableId;
  }

  get tableName(): string {
    return this.props.tableName;
  }

  get alias(): string | null {
    return this.props.alias;
  }

  /**
   * Get the name to use in SQL (alias if set, otherwise table name)
   */
  get effectiveName(): string {
    return this.props.alias ?? this.props.tableName;
  }

  /**
   * Create a new TableReference
   */
  static create(tableId: TableId, tableName: string, alias?: string | null): TableReference {
    if (!tableName || tableName.trim().length === 0) {
      throw new Error('Table name cannot be empty');
    }
    return new TableReference({
      tableId,
      tableName: tableName.trim(),
      alias: alias?.trim() || null,
    });
  }

  /**
   * Create a TableReference with an alias
   */
  withAlias(alias: string): TableReference {
    return new TableReference({
      ...this.props,
      alias: alias.trim(),
    });
  }

  /**
   * Create a TableReference without an alias
   */
  withoutAlias(): TableReference {
    return new TableReference({
      ...this.props,
      alias: null,
    });
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.tableId, this.props.tableName, this.props.alias];
  }

  /**
   * Serialize to plain object
   */
  toJSON(): { tableId: string; tableName: string; alias: string | null } {
    return {
      tableId: this.props.tableId,
      tableName: this.props.tableName,
      alias: this.props.alias,
    };
  }
}
