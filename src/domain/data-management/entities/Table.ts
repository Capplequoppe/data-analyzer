import { AggregateRoot, TableId, createTableId } from '@domain/shared';

import { DuplicateColumnError, ColumnNotFoundError, EmptyTableError } from '../errors';
import { Column, TableName, DataType } from '../value-objects';

/**
 * Properties for creating a new Table
 */
export interface CreateTableProps {
  name: string;
  description?: string | null;
  columns: Array<{
    name: string;
    dataType: DataType;
    nullable?: boolean;
    description?: string | null;
    displayName?: string;
  }>;
}

/**
 * Properties for reconstituting a Table from persistence
 */
export interface ReconstitutTableProps {
  id: string;
  name: string;
  description: string | null;
  columns: Array<{
    name: string;
    dataType: DataType;
    nullable: boolean;
    description: string | null;
    displayName: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Table entity - the main aggregate root for the Data Management context.
 * Represents a user-defined data table with columns.
 */
export class Table extends AggregateRoot<TableId> {
  private _name: TableName;
  private _description: string | null;
  private _columns: Column[];

  private constructor(
    id: TableId,
    name: TableName,
    description: string | null,
    columns: Column[],
    createdAt?: Date,
    updatedAt?: Date
  ) {
    super(id, createdAt, updatedAt);
    this._name = name;
    this._description = description;
    this._columns = columns;
  }

  // Accessors

  get name(): TableName {
    return this._name;
  }

  get description(): string | null {
    return this._description;
  }

  /**
   * Get a readonly copy of the columns array
   */
  get columns(): readonly Column[] {
    return [...this._columns];
  }

  /**
   * Get the number of columns
   */
  get columnCount(): number {
    return this._columns.length;
  }

  // Factory methods

  /**
   * Create a new Table
   * @throws EmptyTableError if no columns provided
   * @throws DuplicateColumnError if duplicate column names
   * @throws InvalidTableNameError if name is invalid
   * @throws InvalidColumnNameError if any column name is invalid
   */
  static create(props: CreateTableProps): Table {
    const tableName = TableName.create(props.name);

    if (!props.columns || props.columns.length === 0) {
      throw new EmptyTableError(props.name);
    }

    // Create columns and check for duplicates
    const columns: Column[] = [];
    const seenNames = new Set<string>();

    for (const colProps of props.columns) {
      const column = Column.create(colProps);
      const normalizedName = column.name.value.toLowerCase();

      if (seenNames.has(normalizedName)) {
        throw new DuplicateColumnError(colProps.name, props.name);
      }

      seenNames.add(normalizedName);
      columns.push(column);
    }

    return new Table(createTableId(), tableName, props.description ?? null, columns);
  }

  /**
   * Reconstitute a Table from persistence
   */
  static reconstitute(props: ReconstitutTableProps): Table {
    const tableName = TableName.fromPersistence(props.name);
    const columns = props.columns.map((col) => Column.reconstitute(col));

    return new Table(
      createTableId(props.id),
      tableName,
      props.description,
      columns,
      props.createdAt,
      props.updatedAt
    );
  }

  // Column operations

  /**
   * Add a column to the table
   * @throws DuplicateColumnError if column with same name exists
   */
  addColumn(column: Column): void {
    if (this.hasColumn(column.name.value)) {
      throw new DuplicateColumnError(column.name.value, this._name.value);
    }

    this._columns.push(column);
    this.markUpdated();
  }

  /**
   * Remove a column from the table by name
   * @throws ColumnNotFoundError if column doesn't exist
   * @throws EmptyTableError if this is the last column
   */
  removeColumn(columnName: string): void {
    const normalizedName = columnName.toLowerCase();
    const index = this._columns.findIndex((col) => col.name.value.toLowerCase() === normalizedName);

    if (index === -1) {
      throw new ColumnNotFoundError(columnName, this._name.value);
    }

    if (this._columns.length === 1) {
      throw new EmptyTableError(this._name.value);
    }

    this._columns.splice(index, 1);
    this.markUpdated();
  }

  /**
   * Get a column by name
   */
  getColumn(columnName: string): Column | undefined {
    const normalizedName = columnName.toLowerCase();
    return this._columns.find((col) => col.name.value.toLowerCase() === normalizedName);
  }

  /**
   * Check if a column exists
   */
  hasColumn(columnName: string): boolean {
    return this.getColumn(columnName) !== undefined;
  }

  /**
   * Update a column's properties
   * @throws ColumnNotFoundError if column doesn't exist
   */
  updateColumn(
    columnName: string,
    updates: {
      dataType?: DataType;
      nullable?: boolean;
      description?: string | null;
      displayName?: string;
    }
  ): void {
    const normalizedName = columnName.toLowerCase();
    const index = this._columns.findIndex((col) => col.name.value.toLowerCase() === normalizedName);

    if (index === -1) {
      throw new ColumnNotFoundError(columnName, this._name.value);
    }

    let column = this._columns[index];

    if (updates.dataType !== undefined) {
      column = column.withType(updates.dataType);
    }
    if (updates.nullable !== undefined) {
      column = column.withNullable(updates.nullable);
    }
    if (updates.description !== undefined) {
      column = column.withDescription(updates.description);
    }
    if (updates.displayName !== undefined) {
      column = column.withDisplayName(updates.displayName);
    }

    this._columns[index] = column;
    this.markUpdated();
  }

  // Table operations

  /**
   * Rename the table
   * @throws InvalidTableNameError if name is invalid
   */
  rename(newName: string): void {
    this._name = TableName.create(newName);
    this.markUpdated();
  }

  /**
   * Update the description
   */
  updateDescription(description: string | null): void {
    this._description = description;
    this.markUpdated();
  }

  /**
   * Serialize to plain object for persistence
   */
  toJSON(): {
    id: string;
    name: string;
    description: string | null;
    columns: Array<{
      name: string;
      dataType: DataType;
      nullable: boolean;
      description: string | null;
      displayName: string;
    }>;
    createdAt: string;
    updatedAt: string;
  } {
    return {
      id: this.id,
      name: this._name.value,
      description: this._description,
      columns: this._columns.map((col) => col.toJSON()),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
