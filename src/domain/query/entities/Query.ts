import { AggregateRoot, QueryId, createQueryId } from '@domain/shared';

import {
  Aggregation,
  ColumnReference,
  ColumnSelection,
  Filter,
  Join,
  OrderBy,
  TableReference,
} from '../value-objects';

/**
 * Domain errors for Query entity
 */
export class QueryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'QueryValidationError';
  }
}

export class InvalidQueryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidQueryError';
  }
}

/**
 * Properties for creating a new Query
 */
export interface CreateQueryProps {
  name: string;
  description?: string | null;
  sourceTable: TableReference;
}

/**
 * Properties for reconstituting a Query from persistence
 */
export interface ReconstitutQueryProps {
  id: string;
  name: string;
  description: string | null;
  sourceTable: {
    tableId: string;
    tableName: string;
    alias: string | null;
  };
  joins: Array<ReturnType<Join['toJSON']>>;
  selectedColumns: Array<ReturnType<ColumnSelection['toJSON']>>;
  filters: unknown[];
  aggregations: unknown[];
  groupBy: Array<ReturnType<ColumnReference['toJSON']>>;
  orderBy: Array<ReturnType<OrderBy['toJSON']>>;
  limit: number | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Query Entity (Aggregate Root)
 *
 * Represents an analytical query that can be built, saved, and executed.
 * Contains all the information needed to generate and execute a SQL query.
 */
export class Query extends AggregateRoot<QueryId> {
  private _name: string;
  private _description: string | null;
  private _sourceTable: TableReference;
  private _joins: Join[];
  private _selectedColumns: ColumnSelection[];
  private _filters: Filter[];
  private _aggregations: Aggregation[];
  private _groupBy: ColumnReference[];
  private _orderBy: OrderBy[];
  private _limit: number | null;

  private constructor(
    id: QueryId,
    name: string,
    description: string | null,
    sourceTable: TableReference,
    joins: Join[],
    selectedColumns: ColumnSelection[],
    filters: Filter[],
    aggregations: Aggregation[],
    groupBy: ColumnReference[],
    orderBy: OrderBy[],
    limit: number | null,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
    this._name = name;
    this._description = description;
    this._sourceTable = sourceTable;
    this._joins = joins;
    this._selectedColumns = selectedColumns;
    this._filters = filters;
    this._aggregations = aggregations;
    this._groupBy = groupBy;
    this._orderBy = orderBy;
    this._limit = limit;
  }

  // Accessors

  get name(): string {
    return this._name;
  }

  get description(): string | null {
    return this._description;
  }

  get sourceTable(): TableReference {
    return this._sourceTable;
  }

  get joins(): readonly Join[] {
    return [...this._joins];
  }

  get selectedColumns(): readonly ColumnSelection[] {
    return [...this._selectedColumns];
  }

  get filters(): readonly Filter[] {
    return [...this._filters];
  }

  get aggregations(): readonly Aggregation[] {
    return [...this._aggregations];
  }

  get groupBy(): readonly ColumnReference[] {
    return [...this._groupBy];
  }

  get orderBy(): readonly OrderBy[] {
    return [...this._orderBy];
  }

  get limit(): number | null {
    return this._limit;
  }

  /**
   * Check if this query has aggregations
   */
  get hasAggregations(): boolean {
    return this._aggregations.length > 0;
  }

  /**
   * Check if this query has joins
   */
  get hasJoins(): boolean {
    return this._joins.length > 0;
  }

  /**
   * Check if this query has filters
   */
  get hasFilters(): boolean {
    return this._filters.length > 0;
  }

  // Factory methods

  /**
   * Create a new Query
   */
  static create(props: CreateQueryProps): Query {
    if (!props.name || props.name.trim().length === 0) {
      throw new QueryValidationError('Query name cannot be empty');
    }

    return new Query(
      createQueryId(),
      props.name.trim(),
      props.description?.trim() || null,
      props.sourceTable,
      [],
      [],
      [],
      [],
      [],
      [],
      null
    );
  }

  /**
   * Reconstitute a Query from persistence
   */
  static reconstitute(props: ReconstitutQueryProps): Query {
    // Reconstruct TableReference
    const sourceTable = TableReference.create(
      props.sourceTable.tableId as Parameters<typeof TableReference.create>[0],
      props.sourceTable.tableName,
      props.sourceTable.alias
    );

    // Reconstruct Joins
    const joins = props.joins.map((j) =>
      Join.create(
        j.relationshipId as Parameters<typeof Join.create>[0],
        TableReference.create(
          j.targetTable.tableId as Parameters<typeof TableReference.create>[0],
          j.targetTable.tableName,
          j.targetTable.alias
        ),
        j.joinType
      )
    );

    // Reconstruct ColumnSelections
    const selectedColumns = props.selectedColumns.map((cs) =>
      ColumnSelection.create(
        ColumnReference.create(
          cs.column.tableId as Parameters<typeof ColumnReference.create>[0],
          cs.column.columnName,
          cs.column.tableAlias
        ),
        cs.alias
      )
    );

    // Reconstruct GroupBy
    const groupBy = props.groupBy.map((g) =>
      ColumnReference.create(
        g.tableId as Parameters<typeof ColumnReference.create>[0],
        g.columnName,
        g.tableAlias
      )
    );

    // Reconstruct OrderBy
    const orderBy = props.orderBy.map((o) => {
      if (typeof o.target === 'string') {
        return OrderBy.createWithAlias(o.target, o.direction);
      }
      return OrderBy.createWithColumn(
        ColumnReference.create(
          o.target.tableId as Parameters<typeof ColumnReference.create>[0],
          o.target.columnName,
          o.target.tableAlias
        ),
        o.direction
      );
    });

    // Reconstruct Filters
    const filters = props.filters.map((f) =>
      Filter.reconstitute(f as Parameters<typeof Filter.reconstitute>[0])
    );

    // Reconstruct Aggregations
    const aggregations = props.aggregations.map((a) =>
      Aggregation.reconstitute(a as Parameters<typeof Aggregation.reconstitute>[0])
    );

    return new Query(
      createQueryId(props.id),
      props.name,
      props.description,
      sourceTable,
      joins,
      selectedColumns,
      filters,
      aggregations,
      groupBy,
      orderBy,
      props.limit,
      props.createdAt,
      props.updatedAt
    );
  }

  // Mutation methods

  /**
   * Rename the query
   */
  rename(name: string): void {
    if (!name || name.trim().length === 0) {
      throw new QueryValidationError('Query name cannot be empty');
    }
    this._name = name.trim();
    this.markUpdated();
  }

  /**
   * Update the description
   */
  setDescription(description: string | null): void {
    this._description = description?.trim() || null;
    this.markUpdated();
  }

  /**
   * Set the source table
   */
  setSourceTable(table: TableReference): void {
    this._sourceTable = table;
    // Clear joins when source table changes (they may no longer be valid)
    this._joins = [];
    this.markUpdated();
  }

  /**
   * Add a join
   */
  addJoin(join: Join): void {
    // Check for duplicate joins to the same table
    const exists = this._joins.some((j) => j.targetTable.tableId === join.targetTable.tableId);
    if (exists) {
      throw new QueryValidationError(`Table '${join.targetTable.tableName}' is already joined`);
    }
    this._joins.push(join);
    this.markUpdated();
  }

  /**
   * Remove a join by relationship ID
   */
  removeJoin(relationshipId: string): void {
    const index = this._joins.findIndex((j) => j.relationshipId === relationshipId);
    if (index !== -1) {
      this._joins.splice(index, 1);
      this.markUpdated();
    }
  }

  /**
   * Set selected columns
   */
  setSelectedColumns(columns: ColumnSelection[]): void {
    this._selectedColumns = [...columns];
    this.markUpdated();
  }

  /**
   * Add a column selection
   */
  addColumn(column: ColumnSelection): void {
    this._selectedColumns.push(column);
    this.markUpdated();
  }

  /**
   * Remove a column selection
   */
  removeColumn(columnName: string, tableId: string): void {
    const index = this._selectedColumns.findIndex(
      (c) => c.column.columnName === columnName && c.column.tableId === tableId
    );
    if (index !== -1) {
      this._selectedColumns.splice(index, 1);
      this.markUpdated();
    }
  }

  /**
   * Add a filter
   */
  addFilter(filter: Filter): void {
    this._filters.push(filter);
    this.markUpdated();
  }

  /**
   * Remove a filter by ID
   */
  removeFilter(filterId: string): void {
    const index = this._filters.findIndex((f) => f.id === filterId);
    if (index !== -1) {
      this._filters.splice(index, 1);
      this.markUpdated();
    }
  }

  /**
   * Set all filters
   */
  setFilters(filters: Filter[]): void {
    this._filters = [...filters];
    this.markUpdated();
  }

  /**
   * Add an aggregation
   */
  addAggregation(aggregation: Aggregation): void {
    // Check for duplicate aliases
    const exists = this._aggregations.some((a) => a.alias === aggregation.alias);
    if (exists) {
      throw new QueryValidationError(`Aggregation alias '${aggregation.alias}' already exists`);
    }
    this._aggregations.push(aggregation);
    this.markUpdated();
  }

  /**
   * Remove an aggregation by ID
   */
  removeAggregation(aggregationId: string): void {
    const index = this._aggregations.findIndex((a) => a.id === aggregationId);
    if (index !== -1) {
      this._aggregations.splice(index, 1);
      this.markUpdated();
    }
  }

  /**
   * Set all aggregations
   */
  setAggregations(aggregations: Aggregation[]): void {
    this._aggregations = [...aggregations];
    this.markUpdated();
  }

  /**
   * Set group by columns
   */
  setGroupBy(columns: ColumnReference[]): void {
    this._groupBy = [...columns];
    this.markUpdated();
  }

  /**
   * Add a group by column
   */
  addGroupBy(column: ColumnReference): void {
    // Check for duplicates
    const exists = this._groupBy.some(
      (g) => g.columnName === column.columnName && g.tableId === column.tableId
    );
    if (!exists) {
      this._groupBy.push(column);
      this.markUpdated();
    }
  }

  /**
   * Remove a group by column
   */
  removeGroupBy(columnName: string, tableId: string): void {
    const index = this._groupBy.findIndex(
      (g) => g.columnName === columnName && g.tableId === tableId
    );
    if (index !== -1) {
      this._groupBy.splice(index, 1);
      this.markUpdated();
    }
  }

  /**
   * Set order by
   */
  setOrderBy(orderBy: OrderBy[]): void {
    this._orderBy = [...orderBy];
    this.markUpdated();
  }

  /**
   * Set the limit
   */
  setLimit(limit: number | null): void {
    if (limit !== null && limit <= 0) {
      throw new QueryValidationError('Limit must be a positive number');
    }
    this._limit = limit;
    this.markUpdated();
  }

  // Validation

  /**
   * Validate the query configuration
   */
  validate(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Source table is required
    if (!this._sourceTable) {
      errors.push('Source table is required');
    }

    // If aggregations exist, group by should be present (unless COUNT(*))
    const hasNonCountAggregations = this._aggregations.some((a) => !this.isCountAll(a));
    if (hasNonCountAggregations && this._groupBy.length === 0 && this._selectedColumns.length > 0) {
      errors.push('Aggregations require GROUP BY clause when selecting columns');
    }

    // Group by columns should be selected (if there are selected columns)
    if (this._groupBy.length > 0 && this._selectedColumns.length > 0) {
      for (const groupCol of this._groupBy) {
        const isSelected = this._selectedColumns.some(
          (sc) =>
            sc.column.columnName === groupCol.columnName && sc.column.tableId === groupCol.tableId
        );
        if (!isSelected) {
          errors.push(`Group by column '${groupCol.columnName}' should be in selected columns`);
        }
      }
    }

    // Order by references should be valid
    for (const order of this._orderBy) {
      if (order.isAlias) {
        // Check if alias exists in aggregations or column selections
        const aliasStr = order.getTargetString();
        const inAggregations = this._aggregations.some((a) => a.alias === aliasStr);
        const inColumns = this._selectedColumns.some(
          (c) => c.alias === aliasStr || c.column.columnName === aliasStr
        );
        if (!inAggregations && !inColumns) {
          errors.push(`Order by alias '${aliasStr}' is not defined`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  private isCountAll(aggregation: Aggregation): boolean {
    return aggregation.isCountAll;
  }

  /**
   * Serialize to plain object for persistence
   */
  toJSON(): {
    id: string;
    name: string;
    description: string | null;
    sourceTable: ReturnType<TableReference['toJSON']>;
    joins: ReturnType<Join['toJSON']>[];
    selectedColumns: ReturnType<ColumnSelection['toJSON']>[];
    filters: unknown[];
    aggregations: unknown[];
    groupBy: ReturnType<ColumnReference['toJSON']>[];
    orderBy: ReturnType<OrderBy['toJSON']>[];
    limit: number | null;
    createdAt: string;
    updatedAt: string;
  } {
    return {
      id: this.id,
      name: this._name,
      description: this._description,
      sourceTable: this._sourceTable.toJSON(),
      joins: this._joins.map((j) => j.toJSON()),
      selectedColumns: this._selectedColumns.map((c) => c.toJSON()),
      filters: this._filters.map((f) => f.toJSON()),
      aggregations: this._aggregations.map((a) => a.toJSON()),
      groupBy: this._groupBy.map((g) => g.toJSON()),
      orderBy: this._orderBy.map((o) => o.toJSON()),
      limit: this._limit,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
