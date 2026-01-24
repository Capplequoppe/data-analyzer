import { Relationship } from '@domain/data-management/entities';
import { DataType } from '@domain/data-management/value-objects';
import { Query } from '@domain/query';

import { DatabaseService, SqlGenerator, TableRepository } from '@application/ports';

/**
 * Query execution errors
 */
export class QueryExecutionError extends Error {
  constructor(
    message: string,
    public readonly sql?: string
  ) {
    super(message);
    this.name = 'QueryExecutionError';
  }
}

export class QueryTimeoutError extends QueryExecutionError {
  constructor(timeoutMs: number) {
    super(`Query execution exceeded ${timeoutMs}ms timeout`);
    this.name = 'QueryTimeoutError';
  }
}

export class QueryCancelledError extends QueryExecutionError {
  constructor() {
    super('Query execution was cancelled');
    this.name = 'QueryCancelledError';
  }
}

/**
 * Column information in query results
 */
export interface ResultColumn {
  name: string;
  alias: string | null;
  dataType: DataType;
  isAggregation: boolean;
}

/**
 * Query execution result
 */
export interface QueryResult {
  columns: ResultColumn[];
  rows: Record<string, unknown>[];
  rowCount: number;
  truncated: boolean;
  executionTime: number;
  sql: string;
}

/**
 * Validation error type
 */
export interface ValidationErrorItem {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

/**
 * Query validation result
 */
export interface ValidationResult {
  valid: boolean;
  errors: ValidationErrorItem[];
  warnings: string[];
}

/**
 * Query execution options
 */
export interface ExecutionOptions {
  /** Abort signal for cancellation */
  signal?: AbortSignal;
  /** Execution timeout in milliseconds */
  timeout?: number;
  /** Maximum rows to return (for preview) */
  maxRows?: number;
}

const DEFAULT_TIMEOUT_MS = 30000;
const DEFAULT_PREVIEW_ROWS = 100;

/**
 * QueryExecutionService
 *
 * Application service that orchestrates query execution:
 * 1. Validates the query
 * 2. Generates SQL
 * 3. Executes against the database
 * 4. Transforms and returns results
 */
export class QueryExecutionService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly sqlGenerator: SqlGenerator,
    private readonly tableRepository: TableRepository,
    private readonly relationships: Relationship[] = []
  ) {}

  /**
   * Update relationships for SQL generation
   */
  setRelationships(relationships: Relationship[]): void {
    this.relationships.length = 0;
    this.relationships.push(...relationships);
  }

  /**
   * Execute a query and return results
   */
  async execute(query: Query, options: ExecutionOptions = {}): Promise<QueryResult> {
    const startTime = performance.now();
    const timeout = options.timeout ?? DEFAULT_TIMEOUT_MS;

    // Validate the query first
    const validation = await this.validate(query);
    if (!validation.valid) {
      const errorMessages = validation.errors.map((e) => e.message).join('; ');
      throw new QueryExecutionError(`Invalid query: ${errorMessages}`);
    }

    // Generate SQL
    const sqlResult = this.sqlGenerator.generate(query);

    // Execute with timeout and cancellation support
    try {
      const rows = await this.executeWithTimeout(
        sqlResult.sql,
        sqlResult.parameters,
        timeout,
        options.signal
      );

      const executionTime = performance.now() - startTime;
      const truncated = options.maxRows !== undefined && rows.length >= options.maxRows;

      // Build result columns
      const columns = this.buildResultColumns(query, rows);

      return {
        columns,
        rows,
        rowCount: rows.length,
        truncated,
        executionTime,
        sql: sqlResult.sql,
      };
    } catch (error) {
      if (error instanceof QueryTimeoutError || error instanceof QueryCancelledError) {
        throw error;
      }
      const message = error instanceof Error ? error.message : String(error);
      throw new QueryExecutionError(message, sqlResult.sql);
    }
  }

  /**
   * Execute a query with limited rows for preview
   */
  async preview(query: Query, limit: number = DEFAULT_PREVIEW_ROWS): Promise<QueryResult> {
    const startTime = performance.now();

    // Validate the query first
    const validation = await this.validate(query);
    if (!validation.valid) {
      const errorMessages = validation.errors.map((e) => e.message).join('; ');
      throw new QueryExecutionError(`Invalid query: ${errorMessages}`);
    }

    // Generate preview SQL (with limit)
    const sqlResult = this.sqlGenerator.generatePreview(query, limit);

    try {
      const rows = await this.databaseService.query<Record<string, unknown>>(
        sqlResult.sql,
        sqlResult.parameters
      );

      const executionTime = performance.now() - startTime;
      const columns = this.buildResultColumns(query, rows);

      return {
        columns,
        rows,
        rowCount: rows.length,
        truncated: rows.length >= limit,
        executionTime,
        sql: sqlResult.sql,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new QueryExecutionError(message, sqlResult.sql);
    }
  }

  /**
   * Validate a query without executing it
   */
  async validate(query: Query): Promise<ValidationResult> {
    const errors: ValidationErrorItem[] = [];
    const warnings: string[] = [];

    // Check source table exists
    const sourceTable = await this.tableRepository.findById(query.sourceTable.tableId);
    if (!sourceTable) {
      errors.push({
        field: 'sourceTable',
        message: `Table '${query.sourceTable.tableName}' not found`,
        severity: 'error',
      });
    } else {
      // Validate column references exist
      const columnNames = new Set(sourceTable.columns.map((c) => c.name.value));

      // Check selected columns
      for (const selection of query.selectedColumns) {
        if (selection.column.tableId === query.sourceTable.tableId) {
          if (!columnNames.has(selection.column.columnName)) {
            errors.push({
              field: 'selectedColumns',
              message: `Column '${selection.column.columnName}' not found in '${query.sourceTable.tableName}'`,
              severity: 'error',
            });
          }
        }
      }

      // Check filter columns
      for (const filter of query.filters) {
        if (filter.column.tableId === query.sourceTable.tableId) {
          if (!columnNames.has(filter.column.columnName)) {
            errors.push({
              field: 'filters',
              message: `Filter column '${filter.column.columnName}' not found in '${query.sourceTable.tableName}'`,
              severity: 'error',
            });
          }
        }
      }

      // Check aggregation columns
      for (const agg of query.aggregations) {
        if (agg.column && agg.column.tableId === query.sourceTable.tableId) {
          if (!columnNames.has(agg.column.columnName)) {
            errors.push({
              field: 'aggregations',
              message: `Aggregation column '${agg.column.columnName}' not found in '${query.sourceTable.tableName}'`,
              severity: 'error',
            });
          }
        }
      }

      // Check group by columns
      for (const groupCol of query.groupBy) {
        if (groupCol.tableId === query.sourceTable.tableId) {
          if (!columnNames.has(groupCol.columnName)) {
            errors.push({
              field: 'groupBy',
              message: `Group by column '${groupCol.columnName}' not found in '${query.sourceTable.tableName}'`,
              severity: 'error',
            });
          }
        }
      }
    }

    // Validate joins
    for (const join of query.joins) {
      const relationship = this.relationships.find((r) => r.id === join.relationshipId);
      if (!relationship) {
        errors.push({
          field: 'joins',
          message: `Relationship for join to '${join.targetTable.tableName}' not found`,
          severity: 'error',
        });
      }

      // Check target table exists
      const targetTable = await this.tableRepository.findById(join.targetTable.tableId);
      if (!targetTable) {
        errors.push({
          field: 'joins',
          message: `Join target table '${join.targetTable.tableName}' not found`,
          severity: 'error',
        });
      }
    }

    // Run domain validation
    const domainValidation = query.validate();
    for (const error of domainValidation.errors) {
      warnings.push(error);
    }

    // Check aggregation/group by rules
    if (
      query.aggregations.length > 0 &&
      query.groupBy.length === 0 &&
      query.selectedColumns.length > 0
    ) {
      const hasNonAggregatedColumns = query.selectedColumns.some((col) => {
        const isGrouped = query.groupBy.some(
          (g) => g.columnName === col.column.columnName && g.tableId === col.column.tableId
        );
        return !isGrouped;
      });

      if (hasNonAggregatedColumns) {
        warnings.push(
          'Selected columns not in GROUP BY clause may cause unexpected results with aggregations'
        );
      }
    }

    return {
      valid: errors.filter((e) => e.severity === 'error').length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Get the SQL that would be generated for a query
   */
  explain(query: Query): { sql: string; parameters: unknown[] } {
    const result = this.sqlGenerator.generate(query);
    return {
      sql: result.sql,
      parameters: result.parameters,
    };
  }

  private async executeWithTimeout(
    sql: string,
    parameters: unknown[],
    timeoutMs: number,
    signal?: AbortSignal
  ): Promise<Record<string, unknown>[]> {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const queryPromise = this.databaseService.query<Record<string, unknown>>(sql, parameters);

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new QueryTimeoutError(timeoutMs));
      }, timeoutMs);
    });

    // Handle abort signal
    if (signal) {
      signal.addEventListener('abort', () => {
        if (timeoutId) clearTimeout(timeoutId);
        // Note: Actual query cancellation would require DuckDB interrupt support
      });
    }

    try {
      const result = await Promise.race([queryPromise, timeoutPromise]);
      return result;
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }
  }

  private buildResultColumns(query: Query, rows: Record<string, unknown>[]): ResultColumn[] {
    const columns: ResultColumn[] = [];

    // If we have rows, use the first row to determine columns
    if (rows.length > 0) {
      const firstRow = rows[0];
      for (const key of Object.keys(firstRow)) {
        // Check if this is an aggregation column
        const aggregation = query.aggregations.find((a) => a.alias === key);
        const selection = query.selectedColumns.find(
          (c) => c.alias === key || c.column.columnName === key
        );

        columns.push({
          name: key,
          alias: aggregation?.alias ?? selection?.alias ?? null,
          dataType: this.inferDataType(firstRow[key]),
          isAggregation: aggregation !== undefined,
        });
      }
    } else {
      // No rows - build columns from query definition
      for (const groupCol of query.groupBy) {
        columns.push({
          name: groupCol.columnName,
          alias: null,
          dataType: DataType.TEXT, // Default to text when we can't infer
          isAggregation: false,
        });
      }

      for (const selection of query.selectedColumns) {
        const isInGroupBy = query.groupBy.some(
          (g) =>
            g.columnName === selection.column.columnName && g.tableId === selection.column.tableId
        );
        if (!isInGroupBy) {
          columns.push({
            name: selection.alias ?? selection.column.columnName,
            alias: selection.alias,
            dataType: DataType.TEXT,
            isAggregation: false,
          });
        }
      }

      for (const agg of query.aggregations) {
        columns.push({
          name: agg.alias,
          alias: agg.alias,
          dataType: DataType.DECIMAL, // Aggregations typically return numeric
          isAggregation: true,
        });
      }
    }

    return columns;
  }

  private inferDataType(value: unknown): DataType {
    if (value === null || value === undefined) {
      return DataType.TEXT;
    }
    if (typeof value === 'number') {
      return Number.isInteger(value) ? DataType.INTEGER : DataType.DECIMAL;
    }
    if (typeof value === 'boolean') {
      return DataType.BOOLEAN;
    }
    if (value instanceof Date) {
      return DataType.TIMESTAMP;
    }
    // Check for ISO date string
    if (typeof value === 'string') {
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return DataType.DATE;
      }
      if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
        return DataType.TIMESTAMP;
      }
    }
    return DataType.TEXT;
  }
}
