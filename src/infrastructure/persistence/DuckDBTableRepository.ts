import { Table } from '@domain/data-management/entities/Table';
import type { TableName } from '@domain/data-management/value-objects';
import { DataType } from '@domain/data-management/value-objects';
import type { TableId } from '@domain/shared';

import {
  EntityNotFoundError,
  DuplicateEntityError,
  PersistenceError,
} from '@application/ports/RepositoryErrors';
import type { TableRepository } from '@application/ports/TableRepository';

import type { DuckDBService } from './DuckDBService';
import { DuckDBTypeMapper } from './DuckDBTypeMapper';

/**
 * Metadata table name for storing Table entities
 */
const METADATA_TABLE = '_data_lens_tables';

/**
 * Prefix for physical data tables to avoid conflicts
 */
const DATA_TABLE_PREFIX = 'tbl_';

/**
 * Row type for metadata table
 */
interface MetadataRow {
  id: string;
  name: string;
  schema_json: string;
  created_at: string;
  updated_at: string;
}

/**
 * DuckDB implementation of TableRepository.
 * Handles both metadata storage and physical table schema management.
 */
export class DuckDBTableRepository implements TableRepository {
  private metadataTableCreated = false;

  constructor(private readonly db: DuckDBService) {}

  /**
   * Ensure the metadata table exists
   */
  private async ensureMetadataTable(): Promise<void> {
    if (this.metadataTableCreated) {
      return;
    }

    try {
      await this.db.execute(`
        CREATE TABLE IF NOT EXISTS ${METADATA_TABLE} (
          id VARCHAR PRIMARY KEY,
          name VARCHAR UNIQUE NOT NULL,
          schema_json VARCHAR NOT NULL,
          created_at TIMESTAMP NOT NULL,
          updated_at TIMESTAMP NOT NULL
        )
      `);
      this.metadataTableCreated = true;
    } catch (error) {
      throw new PersistenceError(
        `Failed to create metadata table: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  /**
   * Get the physical table name for a table ID
   */
  private getPhysicalTableName(tableId: TableId): string {
    // Use a sanitized version of the ID to create a valid table name
    // Replace hyphens with underscores since SQL identifiers don't allow hyphens
    return `${DATA_TABLE_PREFIX}${tableId.replace(/-/g, '_')}`;
  }

  /**
   * Generate CREATE TABLE SQL for a Table entity
   */
  private generateCreateTableSql(table: Table): string {
    const physicalName = this.getPhysicalTableName(table.id as TableId);
    const columns = table.columns
      .map((col) => DuckDBTypeMapper.toColumnDefinition(col.name.value, col.dataType, col.nullable))
      .join(',\n  ');

    return `CREATE TABLE IF NOT EXISTS "${physicalName}" (\n  ${columns}\n)`;
  }

  /**
   * Generate ALTER TABLE statements for schema changes
   */
  private async generateAlterTableSql(existingTable: Table, newTable: Table): Promise<string[]> {
    const physicalName = this.getPhysicalTableName(newTable.id as TableId);
    const statements: string[] = [];

    const existingColumnMap = new Map(
      existingTable.columns.map((col) => [col.name.value.toLowerCase(), col])
    );
    const newColumnMap = new Map(
      newTable.columns.map((col) => [col.name.value.toLowerCase(), col])
    );

    // Find new columns to add
    for (const [normalizedName, newCol] of newColumnMap) {
      if (!existingColumnMap.has(normalizedName)) {
        const colDef = DuckDBTypeMapper.toColumnDefinition(
          newCol.name.value,
          newCol.dataType,
          newCol.nullable
        );
        statements.push(`ALTER TABLE "${physicalName}" ADD COLUMN ${colDef}`);
      }
    }

    // Find columns to remove
    for (const [normalizedName, existingCol] of existingColumnMap) {
      if (!newColumnMap.has(normalizedName)) {
        statements.push(`ALTER TABLE "${physicalName}" DROP COLUMN "${existingCol.name.value}"`);
      }
    }

    // Find columns with type changes
    for (const [normalizedName, newCol] of newColumnMap) {
      const existingCol = existingColumnMap.get(normalizedName);
      if (existingCol && existingCol.dataType !== newCol.dataType) {
        const newType = DuckDBTypeMapper.toDuckDBType(newCol.dataType);
        statements.push(
          `ALTER TABLE "${physicalName}" ALTER COLUMN "${newCol.name.value}" TYPE ${newType}`
        );
      }
    }

    return statements;
  }

  async save(table: Table): Promise<void> {
    await this.ensureMetadataTable();

    try {
      const existingTable = await this.findById(table.id as TableId);
      const tableJson = table.toJSON();
      const schemaJson = JSON.stringify(tableJson);

      if (existingTable) {
        // Update existing table
        await this.db.runTransaction(async () => {
          // Update metadata
          await this.db.execute(
            `UPDATE ${METADATA_TABLE}
             SET name = $1, schema_json = $2, updated_at = $3
             WHERE id = $4`,
            [tableJson.name, schemaJson, tableJson.updatedAt, tableJson.id]
          );

          // Alter physical table schema if needed
          const alterStatements = await this.generateAlterTableSql(existingTable, table);
          for (const stmt of alterStatements) {
            await this.db.execute(stmt);
          }
        });
      } else {
        // Check for duplicate name
        const existingByName = await this.findByName(table.name);
        if (existingByName) {
          throw new DuplicateEntityError('Table', 'name', table.name.value);
        }

        // Create new table
        await this.db.runTransaction(async () => {
          // Create metadata record
          await this.db.execute(
            `INSERT INTO ${METADATA_TABLE} (id, name, schema_json, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5)`,
            [tableJson.id, tableJson.name, schemaJson, tableJson.createdAt, tableJson.updatedAt]
          );

          // Create physical data table
          const createTableSql = this.generateCreateTableSql(table);
          await this.db.execute(createTableSql);
        });
      }
    } catch (error) {
      if (error instanceof DuplicateEntityError) {
        throw error;
      }
      throw new PersistenceError(
        `Failed to save table: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findById(id: TableId): Promise<Table | null> {
    await this.ensureMetadataTable();

    try {
      const row = await this.db.queryOne<MetadataRow>(
        `SELECT * FROM ${METADATA_TABLE} WHERE id = $1`,
        [id]
      );

      if (!row) {
        return null;
      }

      return this.hydrateTable(row);
    } catch (error) {
      throw new PersistenceError(
        `Failed to find table by ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findByName(name: TableName): Promise<Table | null> {
    await this.ensureMetadataTable();

    try {
      const row = await this.db.queryOne<MetadataRow>(
        `SELECT * FROM ${METADATA_TABLE} WHERE name = $1`,
        [name.value]
      );

      if (!row) {
        return null;
      }

      return this.hydrateTable(row);
    } catch (error) {
      throw new PersistenceError(
        `Failed to find table by name: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findAll(): Promise<Table[]> {
    await this.ensureMetadataTable();

    try {
      const rows = await this.db.query<MetadataRow>(
        `SELECT * FROM ${METADATA_TABLE} ORDER BY created_at DESC`
      );

      return rows.map((row) => this.hydrateTable(row));
    } catch (error) {
      throw new PersistenceError(
        `Failed to find all tables: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async delete(id: TableId): Promise<void> {
    await this.ensureMetadataTable();

    const existingTable = await this.findById(id);
    if (!existingTable) {
      throw new EntityNotFoundError('Table', id);
    }

    try {
      await this.db.runTransaction(async () => {
        // Drop physical table first
        const physicalName = this.getPhysicalTableName(id);
        await this.db.execute(`DROP TABLE IF EXISTS "${physicalName}"`);

        // Delete metadata
        await this.db.execute(`DELETE FROM ${METADATA_TABLE} WHERE id = $1`, [id]);
      });
    } catch (error) {
      throw new PersistenceError(
        `Failed to delete table: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async exists(id: TableId): Promise<boolean> {
    await this.ensureMetadataTable();

    try {
      const result = await this.db.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM ${METADATA_TABLE} WHERE id = $1`,
        [id]
      );

      return result !== null && result.count > 0;
    } catch (error) {
      throw new PersistenceError(
        `Failed to check table existence: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async existsByName(name: TableName): Promise<boolean> {
    await this.ensureMetadataTable();

    try {
      const result = await this.db.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM ${METADATA_TABLE} WHERE name = $1`,
        [name.value]
      );

      return result !== null && result.count > 0;
    } catch (error) {
      throw new PersistenceError(
        `Failed to check table name existence: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  /**
   * Get the physical table name for accessing data.
   * This is needed by TableDataRepository.
   */
  getPhysicalTableNameForTable(tableId: TableId): string {
    return this.getPhysicalTableName(tableId);
  }

  /**
   * Hydrate a Table entity from a metadata row
   */
  private hydrateTable(row: MetadataRow): Table {
    const schemaData = JSON.parse(row.schema_json);

    // Ensure columns have DataType enum values, not strings
    const columns = schemaData.columns.map(
      (col: {
        name: string;
        dataType: string | DataType;
        nullable: boolean;
        description: string | null;
        displayName: string;
      }) => ({
        ...col,
        dataType:
          typeof col.dataType === 'string'
            ? DataType[col.dataType as keyof typeof DataType]
            : col.dataType,
      })
    );

    return Table.reconstitute({
      id: row.id,
      name: schemaData.name,
      description: schemaData.description,
      columns,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }
}

// ============================================================================
// Singleton Factory
// ============================================================================

let instance: DuckDBTableRepository | null = null;

/**
 * Get the singleton DuckDBTableRepository instance
 */
export function getDuckDBTableRepository(db: DuckDBService): DuckDBTableRepository {
  if (!instance) {
    instance = new DuckDBTableRepository(db);
  }
  return instance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetDuckDBTableRepository(): void {
  instance = null;
}
