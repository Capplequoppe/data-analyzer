import { ValueObject } from '@domain/shared/ValueObject';

import { ColumnReference } from './ColumnReference';

/**
 * Sort direction
 */
export type SortDirection = 'ASC' | 'DESC';

/**
 * OrderBy target can be a column reference or an aggregation alias
 */
export type OrderByTarget = ColumnReference | string;

/**
 * Properties for OrderBy value object
 */
interface OrderByProps {
  target: OrderByTarget;
  direction: SortDirection;
}

/**
 * OrderBy value object
 *
 * Represents a sort specification in the query.
 * Can sort by a column reference or by an aggregation alias.
 */
export class OrderBy extends ValueObject<OrderByProps> {
  private constructor(props: OrderByProps) {
    super(props);
  }

  get target(): OrderByTarget {
    return this.props.target;
  }

  get direction(): SortDirection {
    return this.props.direction;
  }

  /**
   * Check if sorting by a column reference
   */
  get isColumnReference(): boolean {
    return this.props.target instanceof ColumnReference;
  }

  /**
   * Check if sorting by an alias (aggregation result)
   */
  get isAlias(): boolean {
    return typeof this.props.target === 'string';
  }

  /**
   * Get the target as a string (alias or column name)
   */
  getTargetString(): string {
    if (this.props.target instanceof ColumnReference) {
      return this.props.target.columnName;
    }
    return this.props.target;
  }

  /**
   * Create an OrderBy with a column reference
   */
  static createWithColumn(column: ColumnReference, direction: SortDirection = 'ASC'): OrderBy {
    return new OrderBy({ target: column, direction });
  }

  /**
   * Create an OrderBy with an alias (for aggregation results)
   */
  static createWithAlias(alias: string, direction: SortDirection = 'ASC'): OrderBy {
    if (!alias || alias.trim().length === 0) {
      throw new Error('Alias cannot be empty');
    }
    return new OrderBy({ target: alias.trim(), direction });
  }

  /**
   * Create an OrderBy in ascending order
   */
  ascending(): OrderBy {
    return new OrderBy({ ...this.props, direction: 'ASC' });
  }

  /**
   * Create an OrderBy in descending order
   */
  descending(): OrderBy {
    return new OrderBy({ ...this.props, direction: 'DESC' });
  }

  protected getEqualityComponents(): unknown[] {
    const targetValue =
      this.props.target instanceof ColumnReference ? this.props.target.toJSON() : this.props.target;
    return [targetValue, this.props.direction];
  }

  /**
   * Serialize to plain object
   */
  toJSON(): {
    target: ReturnType<ColumnReference['toJSON']> | string;
    direction: SortDirection;
  } {
    return {
      target:
        this.props.target instanceof ColumnReference
          ? this.props.target.toJSON()
          : this.props.target,
      direction: this.props.direction,
    };
  }
}
