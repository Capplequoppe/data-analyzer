import type { ChartId, QueryId } from '@domain/shared';
import { Chart, ReconstitutChartProps, ChartType } from '@domain/visualization';

import type { ChartRepository } from '@application/ports/ChartRepository';
import { EntityNotFoundError, PersistenceError } from '@application/ports/RepositoryErrors';

import type { DuckDBService } from './DuckDBService';

/**
 * Metadata table name for storing Chart entities
 */
const METADATA_TABLE = '_data_lens_charts';

/**
 * Row type for chart metadata table
 */
interface ChartRow {
  id: string;
  name: string;
  description: string | null;
  chart_type: string;
  query_id: string;
  mapping_json: string;
  options_json: string;
  created_at: string;
  updated_at: string;
}

/**
 * DuckDB implementation of ChartRepository.
 * Stores chart metadata in a dedicated table.
 */
export class DuckDBChartRepository implements ChartRepository {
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
          name VARCHAR NOT NULL,
          description VARCHAR,
          chart_type VARCHAR NOT NULL,
          query_id VARCHAR NOT NULL,
          mapping_json VARCHAR NOT NULL,
          options_json VARCHAR NOT NULL,
          created_at TIMESTAMP NOT NULL,
          updated_at TIMESTAMP NOT NULL
        )
      `);

      // Create index for efficient queries by query_id
      await this.db.execute(`
        CREATE INDEX IF NOT EXISTS idx_chart_query_id ON ${METADATA_TABLE} (query_id)
      `);

      this.metadataTableCreated = true;
    } catch (error) {
      throw new PersistenceError(
        `Failed to create chart metadata table: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async save(chart: Chart): Promise<void> {
    await this.ensureMetadataTable();

    try {
      const existingChart = await this.findById(chart.id);
      const json = chart.toJSON();

      if (existingChart) {
        // Update existing chart
        await this.db.execute(
          `UPDATE ${METADATA_TABLE}
           SET name = $1, description = $2, chart_type = $3, query_id = $4,
               mapping_json = $5, options_json = $6, updated_at = $7
           WHERE id = $8`,
          [
            json.name,
            json.description,
            json.type,
            json.queryId,
            JSON.stringify(json.mapping),
            JSON.stringify(json.options),
            json.updatedAt,
            json.id,
          ]
        );
      } else {
        // Create new chart
        await this.db.execute(
          `INSERT INTO ${METADATA_TABLE}
           (id, name, description, chart_type, query_id, mapping_json, options_json, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            json.id,
            json.name,
            json.description,
            json.type,
            json.queryId,
            JSON.stringify(json.mapping),
            JSON.stringify(json.options),
            json.createdAt,
            json.updatedAt,
          ]
        );
      }
    } catch (error) {
      throw new PersistenceError(
        `Failed to save chart: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findById(id: ChartId): Promise<Chart | null> {
    await this.ensureMetadataTable();

    try {
      const row = await this.db.queryOne<ChartRow>(
        `SELECT * FROM ${METADATA_TABLE} WHERE id = $1`,
        [id]
      );

      if (!row) {
        return null;
      }

      return this.hydrateChart(row);
    } catch (error) {
      throw new PersistenceError(
        `Failed to find chart by ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findByQueryId(queryId: QueryId): Promise<Chart[]> {
    await this.ensureMetadataTable();

    try {
      const rows = await this.db.query<ChartRow>(
        `SELECT * FROM ${METADATA_TABLE} WHERE query_id = $1 ORDER BY updated_at DESC`,
        [queryId]
      );

      return rows.map((row) => this.hydrateChart(row));
    } catch (error) {
      throw new PersistenceError(
        `Failed to find charts by query ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findAll(): Promise<Chart[]> {
    await this.ensureMetadataTable();

    try {
      const rows = await this.db.query<ChartRow>(
        `SELECT * FROM ${METADATA_TABLE} ORDER BY updated_at DESC`
      );

      return rows.map((row) => this.hydrateChart(row));
    } catch (error) {
      throw new PersistenceError(
        `Failed to find all charts: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async delete(id: ChartId): Promise<void> {
    await this.ensureMetadataTable();

    const existingChart = await this.findById(id);
    if (!existingChart) {
      throw new EntityNotFoundError('Chart', id);
    }

    try {
      await this.db.execute(`DELETE FROM ${METADATA_TABLE} WHERE id = $1`, [id]);
    } catch (error) {
      throw new PersistenceError(
        `Failed to delete chart: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async deleteByQueryId(queryId: QueryId): Promise<number> {
    await this.ensureMetadataTable();

    try {
      // Get count before deletion
      const count = await this.countByQueryId(queryId);

      if (count > 0) {
        await this.db.execute(`DELETE FROM ${METADATA_TABLE} WHERE query_id = $1`, [queryId]);
      }

      return count;
    } catch (error) {
      throw new PersistenceError(
        `Failed to delete charts by query ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async exists(id: ChartId): Promise<boolean> {
    await this.ensureMetadataTable();

    try {
      const result = await this.db.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM ${METADATA_TABLE} WHERE id = $1`,
        [id]
      );

      return result !== null && result.count > 0;
    } catch (error) {
      throw new PersistenceError(
        `Failed to check chart existence: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async countByQueryId(queryId: QueryId): Promise<number> {
    await this.ensureMetadataTable();

    try {
      const result = await this.db.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM ${METADATA_TABLE} WHERE query_id = $1`,
        [queryId]
      );

      return result?.count ?? 0;
    } catch (error) {
      throw new PersistenceError(
        `Failed to count charts by query ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  /**
   * Hydrate a Chart entity from a database row
   */
  private hydrateChart(row: ChartRow): Chart {
    const props: ReconstitutChartProps = {
      id: row.id,
      name: row.name,
      description: row.description,
      type: row.chart_type as ChartType,
      queryId: row.query_id,
      mapping: JSON.parse(row.mapping_json),
      options: JSON.parse(row.options_json),
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };

    return Chart.reconstitute(props);
  }
}

// ============================================================================
// Singleton Factory
// ============================================================================

let instance: DuckDBChartRepository | null = null;

/**
 * Get the singleton DuckDBChartRepository instance
 */
export function getDuckDBChartRepository(db: DuckDBService): DuckDBChartRepository {
  if (!instance) {
    instance = new DuckDBChartRepository(db);
  }
  return instance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetDuckDBChartRepository(): void {
  instance = null;
}
