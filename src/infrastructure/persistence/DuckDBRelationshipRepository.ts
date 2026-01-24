import { Relationship } from '@domain/data-management/entities';
import { RelationshipType } from '@domain/data-management/value-objects';
import type { RelationshipId, TableId } from '@domain/shared';

import type { RelationshipRepository } from '@application/ports/RelationshipRepository';
import {
  EntityNotFoundError,
  DuplicateEntityError,
  PersistenceError,
} from '@application/ports/RepositoryErrors';

import type { DuckDBService } from './DuckDBService';

/**
 * Metadata table name for storing Relationship entities
 */
const METADATA_TABLE = '_data_lens_relationships';

/**
 * Row type for relationship metadata table
 */
interface RelationshipRow {
  id: string;
  name: string | null;
  source_table_id: string;
  source_column: string;
  target_table_id: string;
  target_column: string;
  relationship_type: string;
  created_at: string;
  updated_at: string;
}

/**
 * DuckDB implementation of RelationshipRepository.
 * Stores relationship metadata in a dedicated table.
 */
export class DuckDBRelationshipRepository implements RelationshipRepository {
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
          name VARCHAR,
          source_table_id VARCHAR NOT NULL,
          source_column VARCHAR NOT NULL,
          target_table_id VARCHAR NOT NULL,
          target_column VARCHAR NOT NULL,
          relationship_type VARCHAR NOT NULL,
          created_at TIMESTAMP NOT NULL,
          updated_at TIMESTAMP NOT NULL
        )
      `);

      // Create indexes for efficient queries by table ID
      await this.db.execute(`
        CREATE INDEX IF NOT EXISTS idx_rel_source_table ON ${METADATA_TABLE} (source_table_id)
      `);
      await this.db.execute(`
        CREATE INDEX IF NOT EXISTS idx_rel_target_table ON ${METADATA_TABLE} (target_table_id)
      `);

      this.metadataTableCreated = true;
    } catch (error) {
      throw new PersistenceError(
        `Failed to create relationship metadata table: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async save(relationship: Relationship): Promise<void> {
    await this.ensureMetadataTable();

    try {
      const existingRelationship = await this.findById(relationship.id);
      const json = relationship.toJSON();

      if (existingRelationship) {
        // Update existing relationship
        await this.db.execute(
          `UPDATE ${METADATA_TABLE}
           SET name = $1, source_table_id = $2, source_column = $3,
               target_table_id = $4, target_column = $5, relationship_type = $6, updated_at = $7
           WHERE id = $8`,
          [
            json.name,
            json.sourceTableId,
            json.sourceColumnName,
            json.targetTableId,
            json.targetColumnName,
            json.type,
            json.updatedAt,
            json.id,
          ]
        );
      } else {
        // Check for duplicate (same columns)
        const existingByColumns = await this.exists(
          relationship.sourceTableId,
          relationship.sourceColumnName.value,
          relationship.targetTableId,
          relationship.targetColumnName.value
        );

        if (existingByColumns) {
          throw new DuplicateEntityError(
            'Relationship',
            'columns',
            `${json.sourceColumnName} → ${json.targetColumnName}`
          );
        }

        // Create new relationship
        await this.db.execute(
          `INSERT INTO ${METADATA_TABLE}
           (id, name, source_table_id, source_column, target_table_id, target_column, relationship_type, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            json.id,
            json.name,
            json.sourceTableId,
            json.sourceColumnName,
            json.targetTableId,
            json.targetColumnName,
            json.type,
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
        `Failed to save relationship: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findById(id: RelationshipId): Promise<Relationship | null> {
    await this.ensureMetadataTable();

    try {
      const row = await this.db.queryOne<RelationshipRow>(
        `SELECT * FROM ${METADATA_TABLE} WHERE id = $1`,
        [id]
      );

      if (!row) {
        return null;
      }

      return this.hydrateRelationship(row);
    } catch (error) {
      throw new PersistenceError(
        `Failed to find relationship by ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findByTableId(tableId: TableId): Promise<Relationship[]> {
    await this.ensureMetadataTable();

    try {
      const rows = await this.db.query<RelationshipRow>(
        `SELECT * FROM ${METADATA_TABLE}
         WHERE source_table_id = $1 OR target_table_id = $1
         ORDER BY created_at DESC`,
        [tableId]
      );

      return rows.map((row) => this.hydrateRelationship(row));
    } catch (error) {
      throw new PersistenceError(
        `Failed to find relationships by table ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findBySourceTable(tableId: TableId): Promise<Relationship[]> {
    await this.ensureMetadataTable();

    try {
      const rows = await this.db.query<RelationshipRow>(
        `SELECT * FROM ${METADATA_TABLE}
         WHERE source_table_id = $1
         ORDER BY created_at DESC`,
        [tableId]
      );

      return rows.map((row) => this.hydrateRelationship(row));
    } catch (error) {
      throw new PersistenceError(
        `Failed to find relationships by source table: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findByTargetTable(tableId: TableId): Promise<Relationship[]> {
    await this.ensureMetadataTable();

    try {
      const rows = await this.db.query<RelationshipRow>(
        `SELECT * FROM ${METADATA_TABLE}
         WHERE target_table_id = $1
         ORDER BY created_at DESC`,
        [tableId]
      );

      return rows.map((row) => this.hydrateRelationship(row));
    } catch (error) {
      throw new PersistenceError(
        `Failed to find relationships by target table: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async findAll(): Promise<Relationship[]> {
    await this.ensureMetadataTable();

    try {
      const rows = await this.db.query<RelationshipRow>(
        `SELECT * FROM ${METADATA_TABLE} ORDER BY created_at DESC`
      );

      return rows.map((row) => this.hydrateRelationship(row));
    } catch (error) {
      throw new PersistenceError(
        `Failed to find all relationships: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async delete(id: RelationshipId): Promise<void> {
    await this.ensureMetadataTable();

    const existingRelationship = await this.findById(id);
    if (!existingRelationship) {
      throw new EntityNotFoundError('Relationship', id);
    }

    try {
      await this.db.execute(`DELETE FROM ${METADATA_TABLE} WHERE id = $1`, [id]);
    } catch (error) {
      throw new PersistenceError(
        `Failed to delete relationship: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async deleteByTableId(tableId: TableId): Promise<number> {
    await this.ensureMetadataTable();

    try {
      // First count how many will be deleted
      const countResult = await this.db.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM ${METADATA_TABLE}
         WHERE source_table_id = $1 OR target_table_id = $1`,
        [tableId]
      );

      const count = countResult?.count ?? 0;

      if (count > 0) {
        await this.db.execute(
          `DELETE FROM ${METADATA_TABLE}
           WHERE source_table_id = $1 OR target_table_id = $1`,
          [tableId]
        );
      }

      return count;
    } catch (error) {
      throw new PersistenceError(
        `Failed to delete relationships by table ID: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  async exists(
    sourceTableId: TableId,
    sourceColumn: string,
    targetTableId: TableId,
    targetColumn: string
  ): Promise<boolean> {
    await this.ensureMetadataTable();

    try {
      // Check for exact match or reverse match
      const result = await this.db.queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM ${METADATA_TABLE}
         WHERE (source_table_id = $1 AND LOWER(source_column) = LOWER($2)
                AND target_table_id = $3 AND LOWER(target_column) = LOWER($4))
            OR (source_table_id = $3 AND LOWER(source_column) = LOWER($4)
                AND target_table_id = $1 AND LOWER(target_column) = LOWER($2))`,
        [sourceTableId, sourceColumn, targetTableId, targetColumn]
      );

      return result !== null && result.count > 0;
    } catch (error) {
      throw new PersistenceError(
        `Failed to check relationship existence: ${(error as Error).message}`,
        error as Error
      );
    }
  }

  /**
   * Hydrate a Relationship entity from a database row
   */
  private hydrateRelationship(row: RelationshipRow): Relationship {
    return Relationship.reconstitute({
      id: row.id,
      name: row.name,
      sourceTableId: row.source_table_id,
      sourceColumnName: row.source_column,
      targetTableId: row.target_table_id,
      targetColumnName: row.target_column,
      type: row.relationship_type as RelationshipType,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }
}

// ============================================================================
// Singleton Factory
// ============================================================================

let instance: DuckDBRelationshipRepository | null = null;

/**
 * Get the singleton DuckDBRelationshipRepository instance
 */
export function getDuckDBRelationshipRepository(db: DuckDBService): DuckDBRelationshipRepository {
  if (!instance) {
    instance = new DuckDBRelationshipRepository(db);
  }
  return instance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetDuckDBRelationshipRepository(): void {
  instance = null;
}
