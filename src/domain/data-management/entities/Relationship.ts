import { AggregateRoot, RelationshipId, TableId, createRelationshipId } from '@domain/shared';

import { ColumnName, RelationshipType } from '../value-objects';

/**
 * Domain errors for Relationship entity
 */
export class SelfReferentialRelationshipError extends Error {
  constructor() {
    super('A relationship cannot reference the same table as both source and target');
    this.name = 'SelfReferentialRelationshipError';
  }
}

export class InvalidRelationshipTypeError extends Error {
  constructor(type: string) {
    super(`Invalid relationship type: '${type}'`);
    this.name = 'InvalidRelationshipTypeError';
  }
}

export class InvalidRelationshipError extends Error {
  constructor(reason: string) {
    super(`Invalid relationship: ${reason}`);
    this.name = 'InvalidRelationshipError';
  }
}

/**
 * Properties for creating a new Relationship
 */
export interface CreateRelationshipProps {
  name?: string | null;
  sourceTableId: TableId;
  sourceColumnName: string;
  targetTableId: TableId;
  targetColumnName: string;
  type?: RelationshipType;
}

/**
 * Properties for reconstituting a Relationship from persistence
 */
export interface ReconstitutRelationshipProps {
  id: string;
  name: string | null;
  sourceTableId: string;
  sourceColumnName: string;
  targetTableId: string;
  targetColumnName: string;
  type: RelationshipType;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Relationship Entity
 *
 * Represents a foreign key-like relationship between two tables.
 * The relationship connects a column in the source table to a column in the target table.
 *
 * Note: These are "soft" relationships for query assistance, not database constraints.
 */
export class Relationship extends AggregateRoot<RelationshipId> {
  private readonly _name: string | null;
  private readonly _sourceTableId: TableId;
  private readonly _sourceColumnName: ColumnName;
  private readonly _targetTableId: TableId;
  private readonly _targetColumnName: ColumnName;
  private readonly _type: RelationshipType;

  private constructor(
    id: RelationshipId,
    name: string | null,
    sourceTableId: TableId,
    sourceColumnName: ColumnName,
    targetTableId: TableId,
    targetColumnName: ColumnName,
    type: RelationshipType,
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
    this._name = name;
    this._sourceTableId = sourceTableId;
    this._sourceColumnName = sourceColumnName;
    this._targetTableId = targetTableId;
    this._targetColumnName = targetColumnName;
    this._type = type;
  }

  // Accessors

  get name(): string | null {
    return this._name;
  }

  get sourceTableId(): TableId {
    return this._sourceTableId;
  }

  get sourceColumnName(): ColumnName {
    return this._sourceColumnName;
  }

  get targetTableId(): TableId {
    return this._targetTableId;
  }

  get targetColumnName(): ColumnName {
    return this._targetColumnName;
  }

  get type(): RelationshipType {
    return this._type;
  }

  // Factory methods

  /**
   * Create a new Relationship
   * @throws SelfReferentialRelationshipError if source and target tables are the same
   * @throws InvalidColumnNameError if column names are invalid
   */
  static create(props: CreateRelationshipProps): Relationship {
    // Validate source and target are different tables
    if (props.sourceTableId === props.targetTableId) {
      throw new SelfReferentialRelationshipError();
    }

    // Validate column names (will throw InvalidColumnNameError if invalid)
    const sourceColumnName = ColumnName.create(props.sourceColumnName);
    const targetColumnName = ColumnName.create(props.targetColumnName);

    // Default to ONE_TO_MANY if not specified
    const type = props.type ?? RelationshipType.ONE_TO_MANY;

    return new Relationship(
      createRelationshipId(),
      props.name ?? null,
      props.sourceTableId,
      sourceColumnName,
      props.targetTableId,
      targetColumnName,
      type
    );
  }

  /**
   * Reconstitute a Relationship from persistence
   */
  static reconstitute(props: ReconstitutRelationshipProps): Relationship {
    const sourceColumnName = ColumnName.fromPersistence(props.sourceColumnName);
    const targetColumnName = ColumnName.fromPersistence(props.targetColumnName);

    return new Relationship(
      createRelationshipId(props.id),
      props.name,
      props.sourceTableId as TableId,
      sourceColumnName,
      props.targetTableId as TableId,
      targetColumnName,
      props.type,
      props.createdAt,
      props.updatedAt
    );
  }

  // Utility methods

  /**
   * Check if this relationship involves a specific table (as source or target)
   */
  describes(tableId: TableId): boolean {
    return this._sourceTableId === tableId || this._targetTableId === tableId;
  }

  /**
   * Get the table ID on the other side of the relationship
   * @throws InvalidRelationshipError if the given tableId is not part of this relationship
   */
  getOtherTableId(tableId: TableId): TableId {
    if (tableId === this._sourceTableId) {
      return this._targetTableId;
    }
    if (tableId === this._targetTableId) {
      return this._sourceTableId;
    }
    throw new InvalidRelationshipError(`Table '${tableId}' is not part of this relationship`);
  }

  /**
   * Check if the given table is the source of this relationship
   */
  isSource(tableId: TableId): boolean {
    return this._sourceTableId === tableId;
  }

  /**
   * Check if the given table is the target of this relationship
   */
  isTarget(tableId: TableId): boolean {
    return this._targetTableId === tableId;
  }

  /**
   * Check if this relationship is equivalent to another
   * Two relationships are equivalent if they connect the same columns
   * (regardless of name, type, or direction)
   */
  isEquivalentTo(other: Relationship): boolean {
    // Check if they connect the same columns (in either direction)
    const sameDirection =
      this._sourceTableId === other._sourceTableId &&
      this._sourceColumnName.equals(other._sourceColumnName) &&
      this._targetTableId === other._targetTableId &&
      this._targetColumnName.equals(other._targetColumnName);

    const reverseDirection =
      this._sourceTableId === other._targetTableId &&
      this._sourceColumnName.equals(other._targetColumnName) &&
      this._targetTableId === other._sourceTableId &&
      this._targetColumnName.equals(other._sourceColumnName);

    return sameDirection || reverseDirection;
  }

  /**
   * Get a human-readable description of this relationship
   */
  getDescription(): string {
    const sourcePart = `${this._sourceColumnName.value}`;
    const targetPart = `${this._targetColumnName.value}`;
    return `${sourcePart} → ${targetPart}`;
  }

  /**
   * Serialize to plain object for persistence
   */
  toJSON(): {
    id: string;
    name: string | null;
    sourceTableId: string;
    sourceColumnName: string;
    targetTableId: string;
    targetColumnName: string;
    type: RelationshipType;
    createdAt: string;
    updatedAt: string;
  } {
    return {
      id: this.id,
      name: this._name,
      sourceTableId: this._sourceTableId,
      sourceColumnName: this._sourceColumnName.value,
      targetTableId: this._targetTableId,
      targetColumnName: this._targetColumnName.value,
      type: this._type,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
