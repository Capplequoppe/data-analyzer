import type { Column } from '@domain/data-management/value-objects';
import type { TableId } from '@domain/shared';

import {
  EntityNotFoundError,
  PersistenceError,
  DataValidationError,
} from '@application/ports/RepositoryErrors';
import type {
  TableDataRepository,
  QueryOptions,
  RowCriteria,
} from '@application/ports/TableDataRepository';

import type { DuckDBService } from './DuckDBService';
import type { DuckDBTableRepository } from './DuckDBTableRepository';
import { DuckDBTypeMapper } from './DuckDBTypeMapper';

/**
 * DuckDB implementation of TableDataRepository.
 * Handles data operations (INSERT, SELECT, DELETE) on table rows.
 */
export class DuckDBTableDataRepository implements TableDataRepository {
  constructor(
    private readonly db: DuckDBService,
    private readonly tableRepo: DuckDBTableRepository
  ) {}

  /**
   * Get the physical table name and validate table exists
   */
  private async getValidatedTableInfo(
    tableId: TableId
  ): Promise<{ physicalName: string; columns: readonly Column[] }> {
    const table = await this.tableRepo.findById(tableId);
    if (!table) {
      throw new EntityNotFoundError('Table', tableId);
    }

    return {
      physicalName: this.tableRepo.getPhysicalTableNameForTable(tableId),
      columns: table.columns,
    };
  }

  async insertRows(tableId: TableId, rows: Record<string, unknown>[]): Promise<number> {
    if (rows.length === 0) {
      return 0;
    }

    const { physicalName, columns } = await this.getValidatedTableInfo(tableId);

    try {
      // Build column map for type conversion
      const columnMap = new Map(columns.map((col) => [col.name.value.toLowerCase(), col]));

      // Get column names from first row
      const columnNames = Object.keys(rows[0]);

      // Validate that all column names exist in the table
      for (const colName of columnNames) {
        if (!columnMap.has(colName.toLowerCase())) {
          throw new DataValidationError(`Column '${colName}' does not exist in table`, colName);
        }
      }

      // Build INSERT statement
      const quotedColumns = columnNames.map((c) => `"${c}"`).join(', ');
      const placeholders = columnNames.map((_, i) => `$${i + 1}`).join(', ');
      const insertSql = `INSERT INTO "${physicalName}" (${quotedColumns}) VALUES (${placeholders})`;

      let insertedCount = 0;

      // Insert rows in a transaction
      await this.db.runTransaction(async () => {
        for (const row of rows) {
          // Convert values to DuckDB-compatible values
          const values = columnNames.map((colName) => {
            const column = columnMap.get(colName.toLowerCase())!;
            const value = row[colName];
            return DuckDBTypeMapper.toDuckDBValue(value, column.dataType);
          });

          await this.db.execute(insertSql, values);
          insertedCount++;
        }
      });

      return insertedCount;
    } catch (error) {
      if (error instanceof DataValidationError || error instanceof EntityNotFoundError) {
        throw error;
      }
      throw new PersistenceError(
        `Failed to insert rows: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async getRows(tableId: TableId, options?: QueryOptions): Promise<Record<string, unknown>[]> {
    const { physicalName, columns } = await this.getValidatedTableInfo(tableId);

    try {
      let sql = `SELECT * FROM "${physicalName}"`;

      // Add ORDER BY
      if (options?.orderBy && options.orderBy.length > 0) {
        const orderClauses = options.orderBy
          .map((o) => `"${o.column}" ${o.direction.toUpperCase()}`)
          .join(', ');
        sql += ` ORDER BY ${orderClauses}`;
      }

      // Add LIMIT and OFFSET
      if (options?.limit !== undefined) {
        sql += ` LIMIT ${options.limit}`;
      }
      if (options?.offset !== undefined) {
        sql += ` OFFSET ${options.offset}`;
      }

      const rows = await this.db.query<Record<string, unknown>>(sql);

      // Convert DuckDB values to JavaScript values
      const columnMap = new Map(columns.map((col) => [col.name.value.toLowerCase(), col]));

      return rows.map((row) => {
        const converted: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(row)) {
          const column = columnMap.get(key.toLowerCase());
          if (column) {
            converted[key] = DuckDBTypeMapper.fromDuckDBValue(value, column.dataType);
          } else {
            converted[key] = value;
          }
        }
        return converted;
      });
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        throw error;
      }
      throw new PersistenceError(`Failed to get rows: ${(error as Error).message}`, error as Error);
    }
  }

  async getRowCount(tableId: TableId): Promise<number> {
    const { physicalName } = await this.getValidatedTableInfo(tableId);

    try {
      const result = await this.db.queryOne<{ count: bigint | number }>(
        `SELECT COUNT(*) as count FROM "${physicalName}"`
      );

      return result ? Number(result.count) : 0;
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        throw error;
      }
      throw new PersistenceError(
        `Failed to get row count: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async truncate(tableId: TableId): Promise<void> {
    const { physicalName } = await this.getValidatedTableInfo(tableId);

    try {
      // DuckDB supports TRUNCATE
      await this.db.execute(`TRUNCATE "${physicalName}"`);
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        throw error;
      }
      throw new PersistenceError(
        `Failed to truncate table: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async deleteRows(tableId: TableId, criteria: RowCriteria): Promise<number> {
    const { physicalName, columns } = await this.getValidatedTableInfo(tableId);

    // Find the column to validate it exists
    const column = columns.find(
      (c) => c.name.value.toLowerCase() === criteria.column.toLowerCase()
    );
    if (!column) {
      throw new DataValidationError(`Column '${criteria.column}' does not exist`);
    }

    try {
      // Build WHERE clause based on operator
      let whereClause: string;
      const params: unknown[] = [];

      switch (criteria.operator) {
        case 'IS NULL':
          whereClause = `"${criteria.column}" IS NULL`;
          break;
        case 'IS NOT NULL':
          whereClause = `"${criteria.column}" IS NOT NULL`;
          break;
        default:
          whereClause = `"${criteria.column}" ${criteria.operator} $1`;
          params.push(DuckDBTypeMapper.toDuckDBValue(criteria.value, column.dataType));
      }

      // Get count before delete
      const countBefore = await this.getRowCount(tableId);

      await this.db.execute(`DELETE FROM "${physicalName}" WHERE ${whereClause}`, params);

      // Get count after delete to determine deleted rows
      const countAfter = await this.getRowCount(tableId);

      return countBefore - countAfter;
    } catch (error) {
      if (error instanceof EntityNotFoundError || error instanceof DataValidationError) {
        throw error;
      }
      throw new PersistenceError(
        `Failed to delete rows: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async getSample(tableId: TableId, count: number): Promise<Record<string, unknown>[]> {
    const { physicalName, columns } = await this.getValidatedTableInfo(tableId);

    try {
      // Use USING SAMPLE for efficient random sampling
      const rows = await this.db.query<Record<string, unknown>>(
        `SELECT * FROM "${physicalName}" USING SAMPLE ${count} ROWS`
      );

      // Convert DuckDB values
      const columnMap = new Map(columns.map((col) => [col.name.value.toLowerCase(), col]));

      return rows.map((row) => {
        const converted: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(row)) {
          const column = columnMap.get(key.toLowerCase());
          if (column) {
            converted[key] = DuckDBTypeMapper.fromDuckDBValue(value, column.dataType);
          } else {
            converted[key] = value;
          }
        }
        return converted;
      });
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        throw error;
      }
      throw new PersistenceError(
        `Failed to get sample: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async getColumnStats(
    tableId: TableId,
    columnName: string
  ): Promise<{
    min: unknown;
    max: unknown;
    distinctCount: number;
    nullCount: number;
    totalCount: number;
  }> {
    const { physicalName, columns } = await this.getValidatedTableInfo(tableId);

    // Find the column
    const column = columns.find((c) => c.name.value.toLowerCase() === columnName.toLowerCase());
    if (!column) {
      throw new DataValidationError(`Column '${columnName}' does not exist`);
    }

    try {
      const result = await this.db.queryOne<{
        min_val: unknown;
        max_val: unknown;
        distinct_count: bigint | number;
        null_count: bigint | number;
        total_count: bigint | number;
      }>(`
        SELECT
          MIN("${columnName}") as min_val,
          MAX("${columnName}") as max_val,
          COUNT(DISTINCT "${columnName}") as distinct_count,
          SUM(CASE WHEN "${columnName}" IS NULL THEN 1 ELSE 0 END) as null_count,
          COUNT(*) as total_count
        FROM "${physicalName}"
      `);

      if (!result) {
        return {
          min: null,
          max: null,
          distinctCount: 0,
          nullCount: 0,
          totalCount: 0,
        };
      }

      return {
        min: DuckDBTypeMapper.fromDuckDBValue(result.min_val, column.dataType),
        max: DuckDBTypeMapper.fromDuckDBValue(result.max_val, column.dataType),
        distinctCount: Number(result.distinct_count),
        nullCount: Number(result.null_count),
        totalCount: Number(result.total_count),
      };
    } catch (error) {
      if (error instanceof EntityNotFoundError || error instanceof DataValidationError) {
        throw error;
      }
      throw new PersistenceError(
        `Failed to get column stats: ${(error as Error).message}`,
        error as Error
      );
    }
  }
}
