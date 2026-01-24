import { Relationship } from '@domain/data-management/entities';
import {
  Query,
  Aggregation,
  AggregateFunction,
  ColumnReference,
  Filter,
  FilterOperator,
  getPercentileValue,
  JoinType,
  isSingleValue,
  isListValue,
  isRangeValue,
} from '@domain/query';
import { createSafeIdentifier, escapeIdentifier, InvalidIdentifierError } from '@domain/shared';

import { SqlGenerator, SqlGenerationResult } from '@application/ports/SqlGenerator';

/**
 * SQL generation error
 */
export class SqlGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SqlGenerationError';
  }
}

/**
 * Context for SQL generation
 * Tracks parameters and table aliases during generation
 */
interface GenerationContext {
  parameters: unknown[];
  tableAliases: Map<string, string>;
  warnings: string[];
  parameterIndex: number;
  relationships: Map<string, Relationship>;
}

/**
 * DuckDB implementation of SqlGenerator
 *
 * Generates SQL compatible with DuckDB from Query domain objects.
 * Uses parameterized queries to prevent SQL injection.
 */
export class DuckDBSqlGenerator implements SqlGenerator {
  private readonly relationships: Map<string, Relationship>;

  constructor(relationships: Relationship[] = []) {
    this.relationships = new Map(relationships.map((r) => [r.id, r]));
  }

  /**
   * Update relationships for SQL generation
   */
  setRelationships(relationships: Relationship[]): void {
    this.relationships.clear();
    for (const r of relationships) {
      this.relationships.set(r.id, r);
    }
  }

  generate(query: Query): SqlGenerationResult {
    const context: GenerationContext = {
      parameters: [],
      tableAliases: new Map(),
      warnings: [],
      parameterIndex: 1,
      relationships: this.relationships,
    };

    // Build table aliases
    this.buildTableAliases(query, context);

    // Generate each clause
    const selectClause = this.generateSelectClause(query, context);
    const fromClause = this.generateFromClause(query, context);
    const joinClauses = this.generateJoinClauses(query, context);
    const whereClause = this.generateWhereClause(query, context);
    const groupByClause = this.generateGroupByClause(query, context);
    const orderByClause = this.generateOrderByClause(query, context);
    const limitClause = this.generateLimitClause(query);

    // Combine clauses
    const parts = [selectClause, fromClause];

    if (joinClauses) {
      parts.push(joinClauses);
    }
    if (whereClause) {
      parts.push(whereClause);
    }
    if (groupByClause) {
      parts.push(groupByClause);
    }
    if (orderByClause) {
      parts.push(orderByClause);
    }
    if (limitClause) {
      parts.push(limitClause);
    }

    return {
      sql: parts.join('\n'),
      parameters: context.parameters,
      warnings: context.warnings,
    };
  }

  generatePreview(query: Query, limit: number = 100): SqlGenerationResult {
    // Create a copy of the query with a limit if not set
    const effectiveLimit = query.limit ?? limit;
    const result = this.generate(query);

    // If the query doesn't have a limit, add one
    if (query.limit === null) {
      result.sql = result.sql + `\nLIMIT ${effectiveLimit}`;
    }

    return result;
  }

  private buildTableAliases(query: Query, context: GenerationContext): void {
    // Source table
    const sourceAlias =
      query.sourceTable.alias ?? this.generateShortAlias(query.sourceTable.tableName, context);
    context.tableAliases.set(query.sourceTable.tableId, sourceAlias);

    // Joined tables
    for (const join of query.joins) {
      const alias =
        join.targetTable.alias ?? this.generateShortAlias(join.targetTable.tableName, context);
      context.tableAliases.set(join.targetTable.tableId, alias);
    }
  }

  private generateShortAlias(tableName: string, context: GenerationContext): string {
    // Generate a short alias like 't1', 't2', etc.
    const baseAlias = tableName.charAt(0).toLowerCase();
    let alias = baseAlias;
    let counter = 1;

    while (Array.from(context.tableAliases.values()).includes(alias)) {
      alias = `${baseAlias}${counter}`;
      counter++;
    }

    return alias;
  }

  private generateSelectClause(query: Query, context: GenerationContext): string {
    const selections: string[] = [];

    // Add group by columns (if any)
    for (const groupCol of query.groupBy) {
      const colRef = this.formatColumnReference(groupCol, context);
      selections.push(colRef);
    }

    // Add selected columns (that are not already in group by)
    for (const selection of query.selectedColumns) {
      const isInGroupBy = query.groupBy.some(
        (g) =>
          g.columnName === selection.column.columnName && g.tableId === selection.column.tableId
      );

      if (!isInGroupBy) {
        const colRef = this.formatColumnReference(selection.column, context);
        if (selection.alias) {
          selections.push(`${colRef} AS ${this.escapeId(selection.alias)}`);
        } else {
          selections.push(colRef);
        }
      }
    }

    // Add aggregations
    for (const agg of query.aggregations) {
      const aggSql = this.formatAggregation(agg, context);
      selections.push(`${aggSql} AS ${this.escapeId(agg.alias)}`);
    }

    // If nothing selected, select all
    if (selections.length === 0) {
      return 'SELECT *';
    }

    return `SELECT ${selections.join(', ')}`;
  }

  private generateFromClause(query: Query, context: GenerationContext): string {
    const tableName = this.escapeId(query.sourceTable.tableName);
    const alias = context.tableAliases.get(query.sourceTable.tableId);

    if (alias && alias !== query.sourceTable.tableName) {
      return `FROM ${tableName} AS ${this.escapeId(alias)}`;
    }

    return `FROM ${tableName}`;
  }

  private generateJoinClauses(query: Query, context: GenerationContext): string | null {
    if (query.joins.length === 0) {
      return null;
    }

    const joinClauses: string[] = [];

    for (const join of query.joins) {
      const relationship = context.relationships.get(join.relationshipId);
      if (!relationship) {
        context.warnings.push(
          `Relationship '${join.relationshipId}' not found, skipping join to '${join.targetTable.tableName}'`
        );
        continue;
      }

      const joinTypeSql = this.formatJoinType(join.joinType);
      const targetTable = this.escapeId(join.targetTable.tableName);
      const targetAlias = context.tableAliases.get(join.targetTable.tableId);

      // Determine which side of the relationship matches which table
      let sourceAlias: string;
      let sourceCol: string;
      let targetCol: string;

      if (relationship.sourceTableId === query.sourceTable.tableId) {
        sourceAlias =
          context.tableAliases.get(query.sourceTable.tableId) ?? query.sourceTable.tableName;
        sourceCol = relationship.sourceColumnName.value;
        targetCol = relationship.targetColumnName.value;
      } else {
        sourceAlias =
          context.tableAliases.get(query.sourceTable.tableId) ?? query.sourceTable.tableName;
        sourceCol = relationship.targetColumnName.value;
        targetCol = relationship.sourceColumnName.value;
      }

      const onClause = `${this.escapeId(sourceAlias)}.${this.escapeId(sourceCol)} = ${this.escapeId(targetAlias ?? join.targetTable.tableName)}.${this.escapeId(targetCol)}`;

      if (targetAlias && targetAlias !== join.targetTable.tableName) {
        joinClauses.push(
          `${joinTypeSql} ${targetTable} AS ${this.escapeId(targetAlias)} ON ${onClause}`
        );
      } else {
        joinClauses.push(`${joinTypeSql} ${targetTable} ON ${onClause}`);
      }
    }

    return joinClauses.length > 0 ? joinClauses.join('\n') : null;
  }

  private generateWhereClause(query: Query, context: GenerationContext): string | null {
    if (query.filters.length === 0) {
      return null;
    }

    const conditions: string[] = [];

    for (let i = 0; i < query.filters.length; i++) {
      const filter = query.filters[i];
      const condition = this.formatFilter(filter, context);
      conditions.push(condition);
    }

    // Combine with AND (the logicalOperator in Filter is for future complex logic)
    return `WHERE ${conditions.join(' AND ')}`;
  }

  private generateGroupByClause(query: Query, context: GenerationContext): string | null {
    if (query.groupBy.length === 0) {
      return null;
    }

    const columns = query.groupBy.map((col) => this.formatColumnReference(col, context));

    return `GROUP BY ${columns.join(', ')}`;
  }

  private generateOrderByClause(query: Query, context: GenerationContext): string | null {
    if (query.orderBy.length === 0) {
      return null;
    }

    const orders = query.orderBy.map((order) => {
      const target = order.isAlias
        ? this.escapeId(order.getTargetString())
        : this.formatColumnReference(order.target as ColumnReference, context);

      return `${target} ${order.direction}`;
    });

    return `ORDER BY ${orders.join(', ')}`;
  }

  private generateLimitClause(query: Query): string | null {
    if (query.limit === null) {
      return null;
    }

    return `LIMIT ${query.limit}`;
  }

  private formatColumnReference(col: ColumnReference, context: GenerationContext): string {
    const alias = context.tableAliases.get(col.tableId);
    const tablePrefix = alias ?? col.tableAlias;

    if (tablePrefix) {
      return `${this.escapeId(tablePrefix)}.${this.escapeId(col.columnName)}`;
    }

    return this.escapeId(col.columnName);
  }

  private formatAggregation(agg: Aggregation, context: GenerationContext): string {
    const colRef = agg.column ? this.formatColumnReference(agg.column, context) : null;

    switch (agg.function) {
      case AggregateFunction.COUNT:
        return colRef ? `COUNT(${colRef})` : 'COUNT(*)';

      case AggregateFunction.COUNT_DISTINCT:
        return `COUNT(DISTINCT ${colRef})`;

      case AggregateFunction.APPROX_COUNT_DISTINCT:
        return `APPROX_COUNT_DISTINCT(${colRef})`;

      case AggregateFunction.SUM:
        return `SUM(${colRef})`;

      case AggregateFunction.AVG:
        return `AVG(${colRef})`;

      case AggregateFunction.MIN:
        return `MIN(${colRef})`;

      case AggregateFunction.MAX:
        return `MAX(${colRef})`;

      case AggregateFunction.MEDIAN:
        return `MEDIAN(${colRef})`;

      case AggregateFunction.PERCENTILE_50:
      case AggregateFunction.PERCENTILE_75:
      case AggregateFunction.PERCENTILE_90:
      case AggregateFunction.PERCENTILE_95:
      case AggregateFunction.PERCENTILE_99: {
        const percentile = getPercentileValue(agg.function) ?? 0.5;
        // Use DuckDB's QUANTILE_CONT function
        return `QUANTILE_CONT(${colRef}, ${percentile})`;
      }

      case AggregateFunction.APPROX_PERCENTILE_95:
        return `APPROX_QUANTILE(${colRef}, 0.95)`;

      case AggregateFunction.STDDEV:
        return `STDDEV(${colRef})`;

      case AggregateFunction.VARIANCE:
        return `VARIANCE(${colRef})`;

      default:
        throw new SqlGenerationError(`Unsupported aggregate function: ${agg.function}`);
    }
  }

  private formatFilter(filter: Filter, context: GenerationContext): string {
    const colRef = this.formatColumnReference(filter.column, context);
    const value = filter.value;

    switch (filter.operator) {
      case FilterOperator.EQUALS:
        if (isSingleValue(value) && value.value === null) {
          return `${colRef} IS NULL`;
        }
        return `${colRef} = ${this.addParameter(isSingleValue(value) ? value.value : null, context)}`;

      case FilterOperator.NOT_EQUALS:
        if (isSingleValue(value) && value.value === null) {
          return `${colRef} IS NOT NULL`;
        }
        return `${colRef} != ${this.addParameter(isSingleValue(value) ? value.value : null, context)}`;

      case FilterOperator.GREATER_THAN:
        return `${colRef} > ${this.addParameter(isSingleValue(value) ? value.value : null, context)}`;

      case FilterOperator.LESS_THAN:
        return `${colRef} < ${this.addParameter(isSingleValue(value) ? value.value : null, context)}`;

      case FilterOperator.GREATER_OR_EQUAL:
        return `${colRef} >= ${this.addParameter(isSingleValue(value) ? value.value : null, context)}`;

      case FilterOperator.LESS_OR_EQUAL:
        return `${colRef} <= ${this.addParameter(isSingleValue(value) ? value.value : null, context)}`;

      case FilterOperator.CONTAINS:
        if (isSingleValue(value)) {
          const pattern = `%${this.escapeLikePattern(String(value.value))}%`;
          return `${colRef} LIKE ${this.addParameter(pattern, context)}`;
        }
        return `${colRef} LIKE '%'`;

      case FilterOperator.NOT_CONTAINS:
        if (isSingleValue(value)) {
          const pattern = `%${this.escapeLikePattern(String(value.value))}%`;
          return `${colRef} NOT LIKE ${this.addParameter(pattern, context)}`;
        }
        return `${colRef} NOT LIKE '%'`;

      case FilterOperator.STARTS_WITH:
        if (isSingleValue(value)) {
          const pattern = `${this.escapeLikePattern(String(value.value))}%`;
          return `${colRef} LIKE ${this.addParameter(pattern, context)}`;
        }
        return `${colRef} LIKE '%'`;

      case FilterOperator.ENDS_WITH:
        if (isSingleValue(value)) {
          const pattern = `%${this.escapeLikePattern(String(value.value))}`;
          return `${colRef} LIKE ${this.addParameter(pattern, context)}`;
        }
        return `${colRef} LIKE '%'`;

      case FilterOperator.IN:
        if (isListValue(value) && value.values.length > 0) {
          const params = value.values.map((v) => this.addParameter(v, context));
          return `${colRef} IN (${params.join(', ')})`;
        }
        // Empty list - will match nothing
        return `1 = 0`;

      case FilterOperator.NOT_IN:
        if (isListValue(value) && value.values.length > 0) {
          const params = value.values.map((v) => this.addParameter(v, context));
          return `${colRef} NOT IN (${params.join(', ')})`;
        }
        // Empty list - will match everything
        return `1 = 1`;

      case FilterOperator.IS_NULL:
        return `${colRef} IS NULL`;

      case FilterOperator.IS_NOT_NULL:
        return `${colRef} IS NOT NULL`;

      case FilterOperator.BETWEEN:
        if (isRangeValue(value)) {
          const fromParam = this.addParameter(value.from, context);
          const toParam = this.addParameter(value.to, context);
          return `${colRef} BETWEEN ${fromParam} AND ${toParam}`;
        }
        throw new SqlGenerationError('BETWEEN operator requires a range value');

      default:
        throw new SqlGenerationError(`Unsupported filter operator: ${filter.operator}`);
    }
  }

  private formatJoinType(type: JoinType): string {
    switch (type) {
      case JoinType.INNER:
        return 'INNER JOIN';
      case JoinType.LEFT:
        return 'LEFT JOIN';
      case JoinType.RIGHT:
        return 'RIGHT JOIN';
      default:
        return 'LEFT JOIN';
    }
  }

  private addParameter(value: unknown, context: GenerationContext): string {
    // Convert Date to ISO string for DuckDB
    const paramValue = value instanceof Date ? value.toISOString() : value;
    context.parameters.push(paramValue);
    const paramName = `$${context.parameterIndex}`;
    context.parameterIndex++;
    return paramName;
  }

  private escapeId(value: string): string {
    try {
      const safeId = createSafeIdentifier(value);
      return escapeIdentifier(safeId);
    } catch (e) {
      if (e instanceof InvalidIdentifierError) {
        // For invalid identifiers, escape manually with double quotes
        // This handles table/column names with spaces or special chars
        return `"${value.replace(/"/g, '""')}"`;
      }
      throw e;
    }
  }

  private escapeLikePattern(value: string): string {
    // Escape special LIKE characters: %, _, [
    return value.replace(/([%_[])/g, '\\$1');
  }
}
