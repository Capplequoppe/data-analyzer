import { Query, ReconstitutQueryProps } from '@domain/query';
import type { QueryId } from '@domain/shared';

import type { QueryRepository } from '@application/ports/QueryRepository';
import {
  EntityNotFoundError,
  DuplicateEntityError,
  PersistenceError,
} from '@application/ports/RepositoryErrors';

import type { DuckDBService } from './DuckDBService';

/**
 * Metadata table name for storing Query entities
 */
const METADATA_TABLE = '_data_lens_queries';

/**
 * Row type for query metadata table
 */
interface QueryRow {
  id: string;
  name: string;
  description: string | null;
  query_json: string;
  created_at: string;
  updated_at: string;
}

/**
 * DuckDB implementation of QueryRepository.
 * Stores query metadata in a dedicated table.
 */
export class DuckDBQueryRepository implements QueryRepository {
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
          query_json VARCHAR NOT NULL,
          created_at TIMESTAMP NOT NULL,
          updated_at TIMESTAMP NOT NULL
        )
      `);

      // Create index for efficient queries by name
      await this.db.execute(`
        CREATE INDEX IF NOT EXISTS idx_query_name ON ${METADATA_TABLE} (name)
      `);

      this.metadataTableCreated = true;
    } catch (error) {
      throw new PersistenceError(
        `Failed to create query metadata table: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async save(query: Query): Promise<void> {
    await this.ensureMetadataTable();

    try {
      const existingQuery = await this.findById(query.id);
      const json = query.toJSON();

      if (existingQuery) {
        // Update existing query
        await this.db.execute(
          `UPDATE ${METADATA_TABLE}
           SET name = $1, description = $2, query_json = $3, updated_at = $4
           WHERE id = $5`,
          [json.name, json.description, JSON.stringify(json), json.updatedAt, json.id]
        );
      } else {
        // Check for duplicate name
        const existingByName = await this.existsByName(query.name);
        if (existingByName) {
          throw new DuplicateEntityError('Query', 'name', query.name);
        }

        // Create new query
        await this.db.execute(
          `INSERT INTO ${METADATA_TABLE}
           (id, name, description, query_json, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            json.id,
            json.name,
            json.description,
            JSON.stringify(json),
            json.createdAt,
            json.updatedAt,
          ]
        );
      }
    } catch (error) {
      if (error instanceof DuplicateEntityError) {
        throw error;
      }
      throw new PersistenceError(
        `Failed to save query: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findById(id: QueryId): Promise<Query | null> {
    await this.ensureMetadataTable();

    try {
      const row = await this.db.queryOne<QueryRow>(
        `SELECT * FROM ${METADATA_TABLE} WHERE id = $1`,
        [id]
      );

      if (!row) {
        return null;
      }

      return this.hydrateQuery(row);
    } catch (error) {
      throw new PersistenceError(
        `Failed to find query by ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findByName(name: string): Promise<Query | null> {
    await this.ensureMetadataTable();

    try {
      const row = await this.db.queryOne<QueryRow>(
        `SELECT * FROM ${METADATA_TABLE} WHERE LOWER(name) = LOWER($1)`,
        [name]
      );

      if (!row) {
        return null;
      }

      return this.hydrateQuery(row);
    } catch (error) {
      throw new PersistenceError(
        `Failed to find query by name: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findAll(): Promise<Query[]> {
    await this.ensureMetadataTable();

    try {
      const rows = await this.db.query<QueryRow>(
        `SELECT * FROM ${METADATA_TABLE} ORDER BY updated_at DESC`
      );

      return rows.map((row) => this.hydrateQuery(row));
    } catch (error) {
      throw new PersistenceError(
        `Failed to find all queries: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async delete(id: QueryId): Promise<void> {
    await this.ensureMetadataTable();

    const existingQuery = await this.findById(id);
    if (!existingQuery) {
      throw new EntityNotFoundError('Query', id);
    }

    try {
      await this.db.execute(`DELETE FROM ${METADATA_TABLE} WHERE id = $1`, [id]);
    } catch (error) {
      throw new PersistenceError(
        `Failed to delete query: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async exists(id: QueryId): Promise<boolean> {
    await this.ensureMetadataTable();

    try {
      const result = await this.db.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM ${METADATA_TABLE} WHERE id = $1`,
        [id]
      );

      return result !== null && result.count > 0;
    } catch (error) {
      throw new PersistenceError(
        `Failed to check query existence: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async existsByName(name: string): Promise<boolean> {
    await this.ensureMetadataTable();

    try {
      const result = await this.db.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM ${METADATA_TABLE} WHERE LOWER(name) = LOWER($1)`,
        [name]
      );

      return result !== null && result.count > 0;
    } catch (error) {
      throw new PersistenceError(
        `Failed to check query existence by name: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  /**
   * Hydrate a Query entity from a database row
   */
  private hydrateQuery(row: QueryRow): Query {
    const json = JSON.parse(row.query_json) as ReconstitutQueryProps;

    // Ensure dates are properly parsed
    json.createdAt = new Date(row.created_at);
    json.updatedAt = new Date(row.updated_at);

    return Query.reconstitute(json);
  }
}

// ============================================================================
// Singleton Factory
// ============================================================================

let instance: DuckDBQueryRepository | null = null;

/**
 * Get the singleton DuckDBQueryRepository instance
 */
export function getDuckDBQueryRepository(db: DuckDBService): DuckDBQueryRepository {
  if (!instance) {
    instance = new DuckDBQueryRepository(db);
  }
  return instance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetDuckDBQueryRepository(): void {
  instance = null;
}
