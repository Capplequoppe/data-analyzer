import { Dashboard, type ReconstituteDashboardProps } from '@domain/dashboard';
import type { ChartId, DashboardId } from '@domain/shared';

import type { DashboardRepository } from '@application/ports/DashboardRepository';
import { EntityNotFoundError, PersistenceError } from '@application/ports/RepositoryErrors';

import type { DuckDBService } from './DuckDBService';

/**
 * Metadata table name for storing Dashboard entities
 */
const METADATA_TABLE = '_data_lens_dashboards';

/**
 * Row type for dashboard metadata table
 */
interface DashboardRow {
  id: string;
  name: string;
  description: string | null;
  layout_json: string;
  created_at: string;
  updated_at: string;
}

/**
 * DuckDB implementation of DashboardRepository.
 * Stores dashboard metadata and layout in a dedicated table.
 */
export class DuckDBDashboardRepository implements DashboardRepository {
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
          layout_json VARCHAR NOT NULL,
          created_at TIMESTAMP NOT NULL,
          updated_at TIMESTAMP NOT NULL
        )
      `);

      this.metadataTableCreated = true;
    } catch (error) {
      throw new PersistenceError(
        `Failed to create dashboard metadata table: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async save(dashboard: Dashboard): Promise<void> {
    await this.ensureMetadataTable();

    try {
      const existingDashboard = await this.findById(dashboard.id);
      const json = dashboard.toJSON();

      if (existingDashboard) {
        // Update existing dashboard
        await this.db.execute(
          `UPDATE ${METADATA_TABLE}
           SET name = $1, description = $2, layout_json = $3, updated_at = $4
           WHERE id = $5`,
          [json.name, json.description, JSON.stringify(json.layout), json.updatedAt, json.id]
        );
      } else {
        // Create new dashboard
        await this.db.execute(
          `INSERT INTO ${METADATA_TABLE}
           (id, name, description, layout_json, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            json.id,
            json.name,
            json.description,
            JSON.stringify(json.layout),
            json.createdAt,
            json.updatedAt,
          ]
        );
      }
    } catch (error) {
      throw new PersistenceError(
        `Failed to save dashboard: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findById(id: DashboardId): Promise<Dashboard | null> {
    await this.ensureMetadataTable();

    try {
      const row = await this.db.queryOne<DashboardRow>(
        `SELECT * FROM ${METADATA_TABLE} WHERE id = $1`,
        [id]
      );

      if (!row) {
        return null;
      }

      return this.hydrateDashboard(row);
    } catch (error) {
      throw new PersistenceError(
        `Failed to find dashboard by ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findAll(): Promise<Dashboard[]> {
    await this.ensureMetadataTable();

    try {
      const rows = await this.db.query<DashboardRow>(
        `SELECT * FROM ${METADATA_TABLE} ORDER BY updated_at DESC`
      );

      return rows.map((row: DashboardRow) => this.hydrateDashboard(row));
    } catch (error) {
      throw new PersistenceError(
        `Failed to find all dashboards: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findByChartId(chartId: ChartId): Promise<Dashboard[]> {
    await this.ensureMetadataTable();

    try {
      // Use LIKE to search within the layout_json for charts
      const rows = await this.db.query<DashboardRow>(
        `SELECT * FROM ${METADATA_TABLE}
         WHERE layout_json LIKE '%' || $1 || '%'`,
        [chartId]
      );

      // Filter to ensure the chartId is actually a chart reference, not just a substring match
      return rows
        .map((row: DashboardRow) => this.hydrateDashboard(row))
        .filter((dashboard: Dashboard) => dashboard.hasChart(chartId));
    } catch (error) {
      throw new PersistenceError(
        `Failed to find dashboards by chart ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async delete(id: DashboardId): Promise<void> {
    await this.ensureMetadataTable();

    try {
      const exists = await this.exists(id);
      if (!exists) {
        throw new EntityNotFoundError('Dashboard', id);
      }

      await this.db.execute(`DELETE FROM ${METADATA_TABLE} WHERE id = $1`, [id]);
    } catch (error) {
      if (error instanceof EntityNotFoundError) {
        throw error;
      }
      throw new PersistenceError(
        `Failed to delete dashboard: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async exists(id: DashboardId): Promise<boolean> {
    await this.ensureMetadataTable();

    try {
      const result = await this.db.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM ${METADATA_TABLE} WHERE id = $1`,
        [id]
      );
      return (result?.count ?? 0) > 0;
    } catch (error) {
      throw new PersistenceError(
        `Failed to check dashboard existence: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async countByChartId(chartId: ChartId): Promise<number> {
    await this.ensureMetadataTable();

    try {
      const dashboards = await this.findByChartId(chartId);
      return dashboards.length;
    } catch (error) {
      throw new PersistenceError(
        `Failed to count dashboards by chart ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async removeChartFromAll(chartId: ChartId): Promise<number> {
    await this.ensureMetadataTable();

    try {
      const dashboards = await this.findByChartId(chartId);
      let modifiedCount = 0;

      for (const dashboard of dashboards) {
        if (dashboard.hasChart(chartId)) {
          dashboard.removeChart(chartId);
          await this.save(dashboard);
          modifiedCount++;
        }
      }

      return modifiedCount;
    } catch (error) {
      throw new PersistenceError(
        `Failed to remove chart from dashboards: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  /**
   * Convert a database row to a Dashboard entity
   */
  private hydrateDashboard(row: DashboardRow): Dashboard {
    const layoutJson = JSON.parse(row.layout_json);

    const props: ReconstituteDashboardProps = {
      id: row.id,
      name: row.name,
      description: row.description,
      layout: layoutJson,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };

    return Dashboard.reconstitute(props);
  }
}

// Singleton instance holder
let dashboardRepositoryInstance: DuckDBDashboardRepository | null = null;

/**
 * Get or create the DuckDB Dashboard Repository instance.
 */
export function getDuckDBDashboardRepository(db: DuckDBService): DuckDBDashboardRepository {
  if (!dashboardRepositoryInstance) {
    dashboardRepositoryInstance = new DuckDBDashboardRepository(db);
  }
  return dashboardRepositoryInstance;
}

/**
 * Reset the singleton instance (for testing)
 */
export function resetDuckDBDashboardRepository(): void {
  dashboardRepositoryInstance = null;
}
