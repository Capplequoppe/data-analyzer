import { describe, it, expect, beforeEach, vi } from 'vitest';

import { Table } from '@domain/data-management/entities/Table';
import type { InferredSchema } from '@domain/data-management/services';
import { SchemaInferenceEngine } from '@domain/data-management/services';
import { DataType, TableName } from '@domain/data-management/value-objects';
import type { TableId } from '@domain/shared';
import { createTableId } from '@domain/shared';

import type { CsvParserService, ParseResult } from '@application/ports/CsvParserService';
import { DuplicateEntityError } from '@application/ports/RepositoryErrors';
import type { TableDataRepository } from '@application/ports/TableDataRepository';
import type { TableRepository } from '@application/ports/TableRepository';

import { ImportService } from '../ImportService';
import type { ImportRequest, ImportProgress, AppendRequest } from '../ImportService';

// ============================================================================
// Mock factories
// ============================================================================

function createMockFile(content: string, name: string = 'test.csv'): File {
  return new File([content], name, { type: 'text/csv' });
}

function createMockCsvParser(): CsvParserService {
  return {
    validateFile: vi.fn().mockReturnValue({ valid: true }),
    detectDelimiter: vi.fn().mockReturnValue(','),
    parseString: vi.fn().mockReturnValue({
      headers: ['name', 'age'],
      rows: [
        { name: 'Alice', age: '30' },
        { name: 'Bob', age: '25' },
      ],
      totalRows: 2,
      errors: [],
      delimiter: ',',
      hasHeader: true,
    } satisfies ParseResult),
    parse: vi.fn().mockResolvedValue({
      headers: ['name', 'age'],
      rows: [
        { name: 'Alice', age: '30' },
        { name: 'Bob', age: '25' },
      ],
      totalRows: 2,
      errors: [],
      delimiter: ',',
      hasHeader: true,
    } satisfies ParseResult),
    parseStream: vi.fn(),
  };
}

function createMockTableRepository(): TableRepository {
  return {
    save: vi.fn().mockResolvedValue(undefined),
    findById: vi.fn().mockResolvedValue(null),
    findByName: vi.fn().mockResolvedValue(null),
    findAll: vi.fn().mockResolvedValue([]),
    delete: vi.fn().mockResolvedValue(undefined),
    exists: vi.fn().mockResolvedValue(false),
    existsByName: vi.fn().mockResolvedValue(false),
  };
}

function createMockTableDataRepository(): TableDataRepository {
  return {
    insertRows: vi.fn().mockImplementation((_, rows) => Promise.resolve(rows.length)),
    getRows: vi.fn().mockResolvedValue([]),
    getRowCount: vi.fn().mockResolvedValue(0),
    truncate: vi.fn().mockResolvedValue(undefined),
    deleteRows: vi.fn().mockResolvedValue(0),
    getSample: vi.fn().mockResolvedValue([]),
    getColumnStats: vi.fn().mockResolvedValue({
      min: null,
      max: null,
      distinctCount: 0,
      nullCount: 0,
      totalCount: 0,
    }),
  };
}

// ============================================================================
// Tests
// ============================================================================

describe('ImportService', () => {
  let service: ImportService;
  let mockCsvParser: ReturnType<typeof createMockCsvParser>;
  let mockTableRepository: ReturnType<typeof createMockTableRepository>;
  let mockTableDataRepository: ReturnType<typeof createMockTableDataRepository>;
  let schemaInference: SchemaInferenceEngine;

  beforeEach(() => {
    mockCsvParser = createMockCsvParser();
    mockTableRepository = createMockTableRepository();
    mockTableDataRepository = createMockTableDataRepository();
    schemaInference = new SchemaInferenceEngine();

    service = new ImportService(
      mockCsvParser,
      schemaInference,
      mockTableRepository,
      mockTableDataRepository
    );
  });

  describe('previewImport', () => {
    it('should return import preview with inferred schema', async () => {
      const file = createMockFile('name,age\nAlice,30\nBob,25');

      const result = await service.previewImport(file);

      expect(result.fileName).toBe('test.csv');
      expect(result.fileSize).toBeGreaterThan(0);
      expect(result.inferredSchema.columns).toHaveLength(2);
      expect(result.sampleData).toHaveLength(2);
      expect(result.delimiter).toBe(',');
      expect(result.hasHeader).toBe(true);
    });

    it('should respect sample size option', async () => {
      const file = createMockFile('name\nAlice\nBob\nCharlie');

      await service.previewImport(file, { sampleSize: 1 });

      expect(mockCsvParser.parse).toHaveBeenCalledWith(
        file,
        expect.objectContaining({ maxRows: 1 })
      );
    });

    it('should respect delimiter option', async () => {
      const file = createMockFile('name;age\nAlice;30');

      await service.previewImport(file, { delimiter: ';' });

      expect(mockCsvParser.parse).toHaveBeenCalledWith(
        file,
        expect.objectContaining({ delimiter: ';' })
      );
    });

    it('should add warnings for low-confidence inferences', async () => {
      // Mock a parse result that will result in low confidence
      (mockCsvParser.parse as ReturnType<typeof vi.fn>).mockResolvedValue({
        headers: ['mixed'],
        rows: [],
        totalRows: 0,
        errors: [],
        delimiter: ',',
        hasHeader: true,
      });

      const file = createMockFile('mixed\n');
      const result = await service.previewImport(file);

      // Empty data results in low confidence
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should throw error for invalid file', async () => {
      (mockCsvParser.validateFile as ReturnType<typeof vi.fn>).mockReturnValue({
        valid: false,
        error: 'File is empty',
        errorType: 'empty',
      });

      const file = createMockFile('');

      await expect(service.previewImport(file)).rejects.toThrow('File is empty');
    });
  });

  describe('executeImport', () => {
    const createValidRequest = (): ImportRequest => ({
      file: createMockFile('name,age\nAlice,30\nBob,25'),
      tableName: 'test_table',
      columns: [
        { name: 'name', type: DataType.TEXT },
        { name: 'age', type: DataType.INTEGER },
      ],
    });

    it('should successfully import data', async () => {
      const request = createValidRequest();
      const result = await service.executeImport(request);

      expect(result.success).toBe(true);
      expect(result.rowsImported).toBe(2);
      expect(result.errors).toHaveLength(0);
      expect(result.duration).toBeGreaterThan(0);
    });

    it('should create table with correct schema', async () => {
      const request = createValidRequest();
      await service.executeImport(request);

      expect(mockTableRepository.save).toHaveBeenCalledTimes(1);
      const savedTable = vi.mocked(mockTableRepository.save).mock.calls[0][0] as Table;
      expect(savedTable.columns).toHaveLength(2);
    });

    it('should insert rows in batches', async () => {
      (mockCsvParser.parseString as ReturnType<typeof vi.fn>).mockReturnValue({
        headers: ['name'],
        rows: Array.from({ length: 3000 }, (_, i) => ({ name: `User${i}` })),
        totalRows: 3000,
        errors: [],
        delimiter: ',',
        hasHeader: true,
      });

      const request: ImportRequest = {
        file: createMockFile(''),
        tableName: 'big_table',
        columns: [{ name: 'name', type: DataType.TEXT }],
        options: { batchSize: 1000 },
      };

      await service.executeImport(request);

      // Should be called 3 times for 3000 rows with batch size 1000
      expect(mockTableDataRepository.insertRows).toHaveBeenCalledTimes(3);
    });

    it('should report progress during import', async () => {
      const progressCallback = vi.fn();
      const request: ImportRequest = {
        ...createValidRequest(),
        options: { onProgress: progressCallback },
      };

      await service.executeImport(request);

      expect(progressCallback).toHaveBeenCalled();
      const lastCall = progressCallback.mock.calls[
        progressCallback.mock.calls.length - 1
      ][0] as ImportProgress;
      expect(lastCall.percentage).toBe(100);
      expect(lastCall.phase).toBe('inserting');
    });

    it('should throw error for duplicate table name', async () => {
      (mockTableRepository.findByName as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'existing-id',
        name: TableName.create('test_table'),
      } as unknown as Table);

      const request = createValidRequest();

      await expect(service.executeImport(request)).rejects.toThrow(DuplicateEntityError);
    });

    it('should throw error for empty table name', async () => {
      const request: ImportRequest = {
        ...createValidRequest(),
        tableName: '',
      };

      await expect(service.executeImport(request)).rejects.toThrow('Table name is required');
    });

    it('should throw error for no columns', async () => {
      const request: ImportRequest = {
        ...createValidRequest(),
        columns: [],
      };

      await expect(service.executeImport(request)).rejects.toThrow(
        'At least one column is required'
      );
    });

    it('should throw error for duplicate column names', async () => {
      const request: ImportRequest = {
        ...createValidRequest(),
        columns: [
          { name: 'name', type: DataType.TEXT },
          { name: 'Name', type: DataType.TEXT }, // Case-insensitive duplicate
        ],
      };

      await expect(service.executeImport(request)).rejects.toThrow('Duplicate column name');
    });

    it('should handle conversion errors gracefully', async () => {
      (mockCsvParser.parseString as ReturnType<typeof vi.fn>).mockReturnValue({
        headers: ['count'],
        rows: [{ count: '10' }, { count: 'invalid' }, { count: '30' }],
        totalRows: 3,
        errors: [],
        delimiter: ',',
        hasHeader: true,
      });

      const request: ImportRequest = {
        file: createMockFile(''),
        tableName: 'test_table',
        columns: [{ name: 'count', type: DataType.INTEGER }],
      };

      const result = await service.executeImport(request);

      expect(result.success).toBe(true);
      expect(result.errors.length).toBe(1);
      expect(result.rowsImported).toBe(2); // 2 out of 3 rows
    });

    it('should stop import when error threshold exceeded', async () => {
      // Create 20 rows where 60% are invalid (12 invalid, 8 valid)
      // This ensures error rate > 10% threshold
      const rows = Array.from({ length: 20 }, (_, i) => ({
        count: i < 8 ? String(i) : 'invalid', // First 8 valid, rest invalid
      }));

      (mockCsvParser.parseString as ReturnType<typeof vi.fn>).mockReturnValue({
        headers: ['count'],
        rows,
        totalRows: 20,
        errors: [],
        delimiter: ',',
        hasHeader: true,
      });

      const request: ImportRequest = {
        file: createMockFile(''),
        tableName: 'test_table',
        columns: [{ name: 'count', type: DataType.INTEGER }],
        options: { errorThreshold: 0.1 }, // 10% threshold
      };

      const result = await service.executeImport(request);

      // With 12 errors out of 20 rows (60%), should exceed 10% threshold
      expect(result.errors.length).toBe(12);
      expect(result.warnings.some((w) => w.includes('error rate'))).toBe(true);
    });

    describe('type conversion', () => {
      it('should convert boolean values correctly', async () => {
        (mockCsvParser.parseString as ReturnType<typeof vi.fn>).mockReturnValue({
          headers: ['flag'],
          rows: [{ flag: 'true' }, { flag: 'false' }, { flag: 'yes' }, { flag: '1' }],
          totalRows: 4,
          errors: [],
          delimiter: ',',
          hasHeader: true,
        });

        const request: ImportRequest = {
          file: createMockFile(''),
          tableName: 'test_table',
          columns: [{ name: 'flag', type: DataType.BOOLEAN }],
        };

        await service.executeImport(request);

        const insertedRows = vi.mocked(mockTableDataRepository.insertRows).mock.calls[0][1];
        expect(insertedRows[0].flag).toBe(true);
        expect(insertedRows[1].flag).toBe(false);
        expect(insertedRows[2].flag).toBe(true);
        expect(insertedRows[3].flag).toBe(true);
      });

      it('should convert null values correctly', async () => {
        (mockCsvParser.parseString as ReturnType<typeof vi.fn>).mockReturnValue({
          headers: ['value'],
          rows: [{ value: '' }, { value: 'null' }, { value: 'N/A' }],
          totalRows: 3,
          errors: [],
          delimiter: ',',
          hasHeader: true,
        });

        const request: ImportRequest = {
          file: createMockFile(''),
          tableName: 'test_table',
          columns: [{ name: 'value', type: DataType.TEXT, nullable: true }],
        };

        await service.executeImport(request);

        const insertedRows = vi.mocked(mockTableDataRepository.insertRows).mock.calls[0][1];
        expect(insertedRows[0].value).toBeNull();
        expect(insertedRows[1].value).toBeNull();
        expect(insertedRows[2].value).toBeNull();
      });

      it('should throw error for null in non-nullable column', async () => {
        (mockCsvParser.parseString as ReturnType<typeof vi.fn>).mockReturnValue({
          headers: ['required'],
          rows: [{ required: '' }],
          totalRows: 1,
          errors: [],
          delimiter: ',',
          hasHeader: true,
        });

        const request: ImportRequest = {
          file: createMockFile(''),
          tableName: 'test_table',
          columns: [{ name: 'required', type: DataType.TEXT, nullable: false }],
        };

        const result = await service.executeImport(request);

        expect(result.errors.length).toBe(1);
        expect(result.errors[0].message).toContain('Null value');
      });

      it('should convert date values correctly', async () => {
        (mockCsvParser.parseString as ReturnType<typeof vi.fn>).mockReturnValue({
          headers: ['date'],
          rows: [{ date: '2024-01-15' }],
          totalRows: 1,
          errors: [],
          delimiter: ',',
          hasHeader: true,
        });

        const request: ImportRequest = {
          file: createMockFile(''),
          tableName: 'test_table',
          columns: [{ name: 'date', type: DataType.DATE }],
        };

        await service.executeImport(request);

        const insertedRows = vi.mocked(mockTableDataRepository.insertRows).mock.calls[0][1];
        expect(insertedRows[0].date).toBe('2024-01-15');
      });
    });

    it('should delete table on failure after creation', async () => {
      (mockTableDataRepository.insertRows as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error('DB Error')
      );

      const request = createValidRequest();
      const result = await service.executeImport(request);

      expect(result.success).toBe(false);
      expect(mockTableRepository.delete).toHaveBeenCalled();
    });

    it('should stop import when abortSignal is triggered', async () => {
      // Create many rows to ensure cancellation happens mid-import
      const rows = Array.from({ length: 100 }, (_, i) => ({
        name: `Person ${i}`,
        age: String(20 + i),
      }));

      (mockCsvParser.parseString as ReturnType<typeof vi.fn>).mockReturnValue({
        headers: ['name', 'age'],
        rows,
        totalRows: 100,
        errors: [],
        delimiter: ',',
        hasHeader: true,
      });

      const abortController = new AbortController();

      // Abort immediately to simulate user cancellation
      abortController.abort();

      const request: ImportRequest = {
        file: createMockFile(''),
        tableName: 'test_table',
        columns: [
          { name: 'name', type: DataType.TEXT },
          { name: 'age', type: DataType.INTEGER },
        ],
        options: {
          abortSignal: abortController.signal,
        },
      };

      const result = await service.executeImport(request);

      expect(result.cancelled).toBe(true);
      expect(result.success).toBe(false);
      expect(result.warnings.some((w) => w.includes('cancelled'))).toBe(true);
    });
  });

  describe('checkSchemaCompatibility', () => {
    const testTableId = createTableId();

    const createMockTable = () => {
      // Use reconstitute to create table with specific ID for testing
      return Table.reconstitute({
        id: testTableId,
        name: 'existing_table',
        description: null,
        columns: [
          {
            name: 'name',
            dataType: DataType.TEXT,
            nullable: false,
            description: null,
            displayName: 'name',
          },
          {
            name: 'age',
            dataType: DataType.INTEGER,
            nullable: true,
            description: null,
            displayName: 'age',
          },
          {
            name: 'email',
            dataType: DataType.TEXT,
            nullable: true,
            description: null,
            displayName: 'email',
          },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    };

    const createMockInferredSchema = (): InferredSchema => ({
      columns: [
        {
          name: 'name',
          inferredType: DataType.TEXT,
          nullable: false,
          confidence: 0.95,
          sampleValues: ['Alice', 'Bob'],
          alternativeTypes: [],
        },
        {
          name: 'age',
          inferredType: DataType.INTEGER,
          nullable: true,
          confidence: 0.9,
          sampleValues: ['30', '25'],
          alternativeTypes: [],
        },
      ],
    });

    it('should return compatible for matching schemas', async () => {
      const mockTable = createMockTable();
      (mockTableRepository.findById as ReturnType<typeof vi.fn>).mockResolvedValue(mockTable);

      const inferredSchema = createMockInferredSchema();
      const result = await service.checkSchemaCompatibility(testTableId, inferredSchema);

      expect(result.compatible).toBe(true);
      expect(result.suggestedMapping).toHaveLength(2);
      expect(result.issues.filter((i) => i.severity === 'error')).toHaveLength(0);
    });

    it('should return not compatible when table not found', async () => {
      (mockTableRepository.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      const inferredSchema = createMockInferredSchema();
      const result = await service.checkSchemaCompatibility(testTableId, inferredSchema);

      expect(result.compatible).toBe(false);
      expect(result.issues.some((i) => i.message === 'Table not found')).toBe(true);
    });

    it('should warn for extra CSV columns not in table', async () => {
      const mockTable = createMockTable();
      (mockTableRepository.findById as ReturnType<typeof vi.fn>).mockResolvedValue(mockTable);

      const inferredSchema: InferredSchema = {
        columns: [
          ...createMockInferredSchema().columns,
          {
            name: 'extra_column',
            inferredType: DataType.TEXT,
            nullable: true,
            confidence: 0.9,
            sampleValues: ['test'],
            alternativeTypes: [],
          },
        ],
      };

      const result = await service.checkSchemaCompatibility(testTableId, inferredSchema);

      expect(result.compatible).toBe(true);
      expect(result.issues.some((i) => i.message.includes('extra_column'))).toBe(true);
      expect(result.suggestedMapping).toHaveLength(2); // Only matching columns
    });

    it('should error for missing required table columns', async () => {
      const mockTable = createMockTable(); // 'name' is non-nullable
      (mockTableRepository.findById as ReturnType<typeof vi.fn>).mockResolvedValue(mockTable);

      const inferredSchema: InferredSchema = {
        columns: [
          {
            name: 'age',
            inferredType: DataType.INTEGER,
            nullable: true,
            confidence: 0.9,
            sampleValues: ['30'],
            alternativeTypes: [],
          },
        ],
      };

      const result = await service.checkSchemaCompatibility(testTableId, inferredSchema);

      expect(result.compatible).toBe(false);
      expect(result.issues.some((i) => i.severity === 'error' && i.column === 'name')).toBe(true);
    });

    it('should warn for type mismatches', async () => {
      const mockTable = createMockTable();
      (mockTableRepository.findById as ReturnType<typeof vi.fn>).mockResolvedValue(mockTable);

      const inferredSchema: InferredSchema = {
        columns: [
          {
            name: 'name',
            inferredType: DataType.INTEGER, // Mismatched type - INTEGER cannot auto-convert to TEXT target
            nullable: false,
            confidence: 0.95,
            sampleValues: ['123'],
            alternativeTypes: [],
          },
          {
            name: 'age',
            inferredType: DataType.BOOLEAN, // Mismatched type - BOOLEAN cannot convert to INTEGER
            nullable: true,
            confidence: 0.9,
            sampleValues: ['true'],
            alternativeTypes: [],
          },
        ],
      };

      const result = await service.checkSchemaCompatibility(testTableId, inferredSchema);

      expect(result.compatible).toBe(true); // Still compatible, just with warnings
      expect(result.issues.some((i) => i.message.includes('Type mismatch'))).toBe(true);
    });

    it('should provide correct column mapping', async () => {
      const mockTable = createMockTable();
      (mockTableRepository.findById as ReturnType<typeof vi.fn>).mockResolvedValue(mockTable);

      const inferredSchema = createMockInferredSchema();
      const result = await service.checkSchemaCompatibility(testTableId, inferredSchema);

      expect(result.suggestedMapping).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            sourceColumn: 'name',
            targetColumn: 'name',
            type: DataType.TEXT,
          }),
          expect.objectContaining({
            sourceColumn: 'age',
            targetColumn: 'age',
            type: DataType.INTEGER,
          }),
        ])
      );
    });
  });

  describe('appendToTable', () => {
    const testTableId = createTableId();

    const createMockTable = () => {
      return Table.reconstitute({
        id: testTableId,
        name: 'existing_table',
        description: null,
        columns: [
          {
            name: 'name',
            dataType: DataType.TEXT,
            nullable: false,
            description: null,
            displayName: 'name',
          },
          {
            name: 'age',
            dataType: DataType.INTEGER,
            nullable: true,
            description: null,
            displayName: 'age',
          },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    };

    const createValidAppendRequest = (): AppendRequest => ({
      file: createMockFile('name,age\nCharlie,35\nDiana,28'),
      tableId: testTableId,
      columnMapping: [
        { sourceColumn: 'name', targetColumn: 'name', type: DataType.TEXT, nullable: false },
        { sourceColumn: 'age', targetColumn: 'age', type: DataType.INTEGER, nullable: true },
      ],
    });

    beforeEach(() => {
      const mockTable = createMockTable();
      (mockTableRepository.findById as ReturnType<typeof vi.fn>).mockResolvedValue(mockTable);
    });

    it('should successfully append data to existing table', async () => {
      const request = createValidAppendRequest();
      const result = await service.appendToTable(request);

      expect(result.success).toBe(true);
      expect(result.rowsImported).toBe(2);
      expect(result.tableId).toBe(testTableId);
      expect(result.errors).toHaveLength(0);
    });

    it('should not create a new table', async () => {
      const request = createValidAppendRequest();
      await service.appendToTable(request);

      expect(mockTableRepository.save).not.toHaveBeenCalled();
    });

    it('should insert rows into existing table', async () => {
      const request = createValidAppendRequest();
      await service.appendToTable(request);

      expect(mockTableDataRepository.insertRows).toHaveBeenCalledWith(
        testTableId,
        expect.arrayContaining([
          expect.objectContaining({ name: 'Alice', age: 30 }),
          expect.objectContaining({ name: 'Bob', age: 25 }),
        ])
      );
    });

    it('should throw error when table not found', async () => {
      (mockTableRepository.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      const request = createValidAppendRequest();

      await expect(service.appendToTable(request)).rejects.toThrow('Table not found');
    });

    it('should throw error for empty table ID', async () => {
      const request: AppendRequest = {
        ...createValidAppendRequest(),
        tableId: '' as TableId,
      };

      await expect(service.appendToTable(request)).rejects.toThrow('Table ID is required');
    });

    it('should throw error for empty column mapping', async () => {
      const request: AppendRequest = {
        ...createValidAppendRequest(),
        columnMapping: [],
      };

      await expect(service.appendToTable(request)).rejects.toThrow(
        'At least one column mapping is required'
      );
    });

    it('should handle conversion errors gracefully', async () => {
      (mockCsvParser.parseString as ReturnType<typeof vi.fn>).mockReturnValue({
        headers: ['name', 'age'],
        rows: [
          { name: 'Valid', age: '30' },
          { name: 'Invalid', age: 'not-a-number' },
          { name: 'Valid2', age: '25' },
        ],
        totalRows: 3,
        errors: [],
        delimiter: ',',
        hasHeader: true,
      });

      const request = createValidAppendRequest();
      const result = await service.appendToTable(request);

      expect(result.success).toBe(true);
      expect(result.errors).toHaveLength(1);
      expect(result.rowsImported).toBe(2);
    });

    it('should report progress during append', async () => {
      const progressCallback = vi.fn();
      const request: AppendRequest = {
        ...createValidAppendRequest(),
        options: { onProgress: progressCallback },
      };

      await service.appendToTable(request);

      expect(progressCallback).toHaveBeenCalled();
      const lastCall = progressCallback.mock.calls[
        progressCallback.mock.calls.length - 1
      ][0] as ImportProgress;
      expect(lastCall.percentage).toBe(100);
      expect(lastCall.phase).toBe('inserting');
    });

    it('should use column mapping for type conversion', async () => {
      (mockCsvParser.parseString as ReturnType<typeof vi.fn>).mockReturnValue({
        headers: ['csv_name', 'csv_age'],
        rows: [{ csv_name: 'Test', csv_age: '42' }],
        totalRows: 1,
        errors: [],
        delimiter: ',',
        hasHeader: true,
      });

      const request: AppendRequest = {
        file: createMockFile(''),
        tableId: testTableId,
        columnMapping: [
          { sourceColumn: 'csv_name', targetColumn: 'name', type: DataType.TEXT, nullable: false },
          { sourceColumn: 'csv_age', targetColumn: 'age', type: DataType.INTEGER, nullable: true },
        ],
      };

      await service.appendToTable(request);

      expect(mockTableDataRepository.insertRows).toHaveBeenCalledWith(testTableId, [
        { name: 'Test', age: 42 },
      ]);
    });
  });
});
