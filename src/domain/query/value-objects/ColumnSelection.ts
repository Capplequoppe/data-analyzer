import { ValueObject } from '@domain/shared/ValueObject';

import { ColumnReference } from './ColumnReference';

/**
 * Properties for ColumnSelection value object
 */
interface ColumnSelectionProps {
  column: ColumnReference;
  alias: string | null;
}

/**
 * ColumnSelection value object
 *
 * Represents a column selected in the query with an optional alias.
 * e.g., SELECT country AS region, mrr AS monthly_revenue
 */
export class ColumnSelection extends ValueObject<ColumnSelectionProps> {
  private constructor(props: ColumnSelectionProps) {
    super(props);
  }

  get column(): ColumnReference {
    return this.props.column;
  }

  get alias(): string | null {
    return this.props.alias;
  }

  /**
   * Get the effective name (alias if set, otherwise column name)
   */
  get effectiveName(): string {
    return this.props.alias ?? this.props.column.columnName;
  }

  /**
   * Create a new ColumnSelection
   */
  static create(column: ColumnReference, alias?: string | null): ColumnSelection {
    const trimmedAlias = alias?.trim();
    // Validate alias if provided
    if (trimmedAlias && !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(trimmedAlias)) {
      throw new Error(
        `Invalid alias: '${trimmedAlias}'. Alias must start with a letter or underscore and contain only letters, numbers, and underscores.`
      );
    }
    return new ColumnSelection({
      column,
      alias: trimmedAlias || null,
    });
  }

  /**
   * Create a ColumnSelection with an alias
   */
  withAlias(alias: string): ColumnSelection {
    return ColumnSelection.create(this.props.column, alias);
  }

  /**
   * Create a ColumnSelection without an alias
   */
  withoutAlias(): ColumnSelection {
    return new ColumnSelection({
      ...this.props,
      alias: null,
    });
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.column, this.props.alias];
  }

  /**
   * Serialize to plain object
   */
  toJSON(): { column: ReturnType<ColumnReference['toJSON']>; alias: string | null } {
    return {
      column: this.props.column.toJSON(),
      alias: this.props.alias,
    };
  }
}
