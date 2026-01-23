import { describe, it, expect, beforeEach } from 'vitest';

import { DataType } from '../../value-objects/DataType';
import { SchemaInferenceEngine } from '../SchemaInferenceEngine';
import type { InferenceInput } from '../SchemaInferenceEngine';

describe('SchemaInferenceEngine', () => {
  let engine: SchemaInferenceEngine;

  beforeEach(() => {
    engine = new SchemaInferenceEngine();
  });

  describe('Boolean detection', () => {
    it('should detect true/false boolean column', () => {
      const input: InferenceInput = {
        headers: ['active'],
        sampleRows: [{ active: 'true' }, { active: 'false' }, { active: 'true' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.BOOLEAN);
      expect(result.columns[0].confidence).toBeGreaterThanOrEqual(0.5);
    });

    it('should detect yes/no boolean column', () => {
      const input: InferenceInput = {
        headers: ['confirmed'],
        sampleRows: [{ confirmed: 'yes' }, { confirmed: 'no' }, { confirmed: 'YES' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.BOOLEAN);
    });

    it('should detect 1/0 boolean column', () => {
      const input: InferenceInput = {
        headers: ['flag'],
        sampleRows: [{ flag: '1' }, { flag: '0' }, { flag: '1' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.BOOLEAN);
    });
  });

  describe('Integer detection', () => {
    it('should detect integer column', () => {
      const input: InferenceInput = {
        headers: ['count'],
        sampleRows: [{ count: '10' }, { count: '25' }, { count: '100' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.INTEGER);
    });

    it('should detect negative integers', () => {
      const input: InferenceInput = {
        headers: ['balance'],
        sampleRows: [{ balance: '-50' }, { balance: '100' }, { balance: '-25' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.INTEGER);
    });

    it('should treat leading zeros as TEXT (could be ID/zipcode)', () => {
      const input: InferenceInput = {
        headers: ['zipcode'],
        sampleRows: [{ zipcode: '01234' }, { zipcode: '05678' }, { zipcode: '09012' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.TEXT);
    });
  });

  describe('Decimal detection', () => {
    it('should detect decimal column', () => {
      const input: InferenceInput = {
        headers: ['price'],
        sampleRows: [{ price: '10.99' }, { price: '25.50' }, { price: '100.00' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.DECIMAL);
    });

    it('should detect scientific notation as decimal', () => {
      const input: InferenceInput = {
        headers: ['value'],
        sampleRows: [{ value: '1.5e10' }, { value: '2.3e-5' }, { value: '9.8e+2' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.DECIMAL);
    });

    it('should track decimal precision and scale', () => {
      const input: InferenceInput = {
        headers: ['amount'],
        sampleRows: [{ amount: '100.12' }, { amount: '1000.345' }, { amount: '50.1' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.DECIMAL);
      expect(result.columns[0].scale).toBe(3); // Max decimal places
    });
  });

  describe('Date detection', () => {
    it('should detect ISO date format (YYYY-MM-DD)', () => {
      const input: InferenceInput = {
        headers: ['date'],
        sampleRows: [{ date: '2024-01-15' }, { date: '2024-02-20' }, { date: '2024-03-25' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.DATE);
    });

    it('should detect date with slashes (YYYY/MM/DD)', () => {
      const input: InferenceInput = {
        headers: ['date'],
        sampleRows: [{ date: '2024/01/15' }, { date: '2024/02/20' }, { date: '2024/03/25' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.DATE);
    });

    it('should fall back to TEXT for ambiguous dates (MM/DD/YYYY)', () => {
      const input: InferenceInput = {
        headers: ['date'],
        sampleRows: [{ date: '01/02/2024' }, { date: '03/04/2024' }, { date: '05/06/2024' }],
      };

      const result = engine.inferSchema(input);

      // These could be MM/DD or DD/MM - ambiguous
      expect(result.columns[0].inferredType).toBe(DataType.TEXT);
      expect(result.columns[0].confidence).toBeLessThan(0.5);
    });
  });

  describe('Timestamp detection', () => {
    it('should detect ISO 8601 timestamp', () => {
      const input: InferenceInput = {
        headers: ['created_at'],
        sampleRows: [
          { created_at: '2024-01-15T10:30:00Z' },
          { created_at: '2024-02-20T14:45:30Z' },
          { created_at: '2024-03-25T08:15:00Z' },
        ],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.TIMESTAMP);
    });

    it('should detect datetime with space separator', () => {
      const input: InferenceInput = {
        headers: ['timestamp'],
        sampleRows: [
          { timestamp: '2024-01-15 10:30:00' },
          { timestamp: '2024-02-20 14:45:30' },
          { timestamp: '2024-03-25 08:15:00' },
        ],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.TIMESTAMP);
    });
  });

  describe('TEXT detection', () => {
    it('should detect plain text column', () => {
      const input: InferenceInput = {
        headers: ['name'],
        sampleRows: [{ name: 'Alice' }, { name: 'Bob' }, { name: 'Charlie' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.TEXT);
    });

    it('should detect mixed content as TEXT', () => {
      const input: InferenceInput = {
        headers: ['mixed'],
        sampleRows: [{ mixed: '123' }, { mixed: 'abc' }, { mixed: '456' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.TEXT);
    });
  });

  describe('Null handling', () => {
    it('should mark column as nullable when nulls present', () => {
      const input: InferenceInput = {
        headers: ['value'],
        sampleRows: [{ value: '10' }, { value: '' }, { value: '20' }, { value: 'null' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].nullable).toBe(true);
    });

    it('should not affect type inference when nulls present', () => {
      const input: InferenceInput = {
        headers: ['count'],
        sampleRows: [
          { count: '10' },
          { count: '' },
          { count: '20' },
          { count: 'N/A' },
          { count: '30' },
        ],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.INTEGER);
      expect(result.columns[0].nullable).toBe(true);
    });

    it('should use custom null values', () => {
      const input: InferenceInput = {
        headers: ['value'],
        sampleRows: [{ value: '10' }, { value: 'MISSING' }, { value: '20' }],
        options: {
          nullValues: ['MISSING', ''],
        },
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.INTEGER);
      expect(result.columns[0].nullable).toBe(true);
    });

    it('should handle all-null column', () => {
      const input: InferenceInput = {
        headers: ['empty'],
        sampleRows: [{ empty: '' }, { empty: 'null' }, { empty: 'N/A' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.TEXT);
      expect(result.columns[0].nullable).toBe(true);
      expect(result.columns[0].confidence).toBeLessThan(0.2);
    });
  });

  describe('ENUM suggestion', () => {
    it('should suggest ENUM for low-cardinality TEXT column', () => {
      const input: InferenceInput = {
        headers: ['status'],
        sampleRows: [
          { status: 'active' },
          { status: 'inactive' },
          { status: 'pending' },
          { status: 'active' },
          { status: 'inactive' },
          { status: 'active' },
          { status: 'pending' },
          { status: 'active' },
        ],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.TEXT);
      const enumAlternative = result.columns[0].alternativeTypes.find((t) => t.type === 'ENUM');
      expect(enumAlternative).toBeDefined();
      expect(enumAlternative?.values).toContain('active');
      expect(enumAlternative?.values).toContain('inactive');
      expect(enumAlternative?.values).toContain('pending');
    });

    it('should not suggest ENUM for high-cardinality column', () => {
      const rows = Array.from({ length: 200 }, (_, i) => ({
        id: `unique-id-${i}`,
      }));

      const input: InferenceInput = {
        headers: ['id'],
        sampleRows: rows,
      };

      const result = engine.inferSchema(input);

      const enumAlternative = result.columns[0].alternativeTypes.find((t) => t.type === 'ENUM');
      expect(enumAlternative).toBeUndefined();
    });
  });

  describe('Multiple columns', () => {
    it('should infer types for multiple columns', () => {
      const input: InferenceInput = {
        headers: ['name', 'age', 'active', 'created'],
        sampleRows: [
          { name: 'Alice', age: '30', active: 'true', created: '2024-01-15' },
          { name: 'Bob', age: '25', active: 'false', created: '2024-02-20' },
          { name: 'Charlie', age: '35', active: 'true', created: '2024-03-25' },
        ],
      };

      const result = engine.inferSchema(input);

      expect(result.columns).toHaveLength(4);
      expect(result.columns[0].inferredType).toBe(DataType.TEXT); // name
      expect(result.columns[1].inferredType).toBe(DataType.INTEGER); // age
      expect(result.columns[2].inferredType).toBe(DataType.BOOLEAN); // active
      expect(result.columns[3].inferredType).toBe(DataType.DATE); // created
    });
  });

  describe('Strict mode', () => {
    it('should fall back to TEXT for ambiguous types in strict mode', () => {
      const input: InferenceInput = {
        headers: ['value'],
        sampleRows: [{ value: '1' }, { value: '0' }, { value: '1' }],
        options: {
          strictMode: true,
        },
      };

      const result = engine.inferSchema(input);

      // 1/0 could be BOOLEAN, INTEGER, or DECIMAL - ambiguous
      expect(result.columns[0].inferredType).toBe(DataType.TEXT);
    });
  });

  describe('Sample values', () => {
    it('should include sample values in result', () => {
      const input: InferenceInput = {
        headers: ['name'],
        sampleRows: [
          { name: 'Alice' },
          { name: 'Bob' },
          { name: 'Charlie' },
          { name: 'Diana' },
          { name: 'Eve' },
          { name: 'Frank' },
        ],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].sampleValues.length).toBeGreaterThan(0);
      expect(result.columns[0].sampleValues.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Confidence calculation', () => {
    it('should have high confidence for unambiguous types', () => {
      const input: InferenceInput = {
        headers: ['count'],
        sampleRows: [{ count: '100' }, { count: '200' }, { count: '300' }],
      };

      const result = engine.inferSchema(input);

      // INTEGER is very specific, so confidence should be high
      expect(result.columns[0].confidence).toBeGreaterThan(0.3);
    });

    it('should have lower confidence when nulls are present', () => {
      const inputWithoutNulls: InferenceInput = {
        headers: ['count'],
        sampleRows: [{ count: '100' }, { count: '200' }, { count: '300' }],
      };

      const inputWithNulls: InferenceInput = {
        headers: ['count'],
        sampleRows: [{ count: '100' }, { count: '' }, { count: '300' }],
      };

      const resultWithoutNulls = engine.inferSchema(inputWithoutNulls);
      const resultWithNulls = engine.inferSchema(inputWithNulls);

      expect(resultWithNulls.columns[0].confidence).toBeLessThanOrEqual(
        resultWithoutNulls.columns[0].confidence
      );
    });
  });

  describe('Edge cases', () => {
    it('should handle empty headers array', () => {
      const input: InferenceInput = {
        headers: [],
        sampleRows: [],
      };

      const result = engine.inferSchema(input);

      expect(result.columns).toHaveLength(0);
    });

    it('should handle empty sample rows', () => {
      const input: InferenceInput = {
        headers: ['col1', 'col2'],
        sampleRows: [],
      };

      const result = engine.inferSchema(input);

      expect(result.columns).toHaveLength(2);
      expect(result.columns[0].inferredType).toBe(DataType.TEXT);
      expect(result.columns[0].confidence).toBeLessThan(0.2);
    });

    it('should respect sample size limit', () => {
      const rows = Array.from({ length: 2000 }, (_, i) => ({
        value: String(i),
      }));

      const input: InferenceInput = {
        headers: ['value'],
        sampleRows: rows,
        options: {
          sampleSize: 100,
        },
      };

      const result = engine.inferSchema(input);

      // Should still work, just on limited sample
      expect(result.columns[0].inferredType).toBe(DataType.INTEGER);
    });

    it('should handle missing column values in rows', () => {
      const input: InferenceInput = {
        headers: ['a', 'b'],
        sampleRows: [{ a: '1' }, { a: '2', b: '3' }, { b: '4' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns).toHaveLength(2);
      // Missing values treated as null
      expect(result.columns[0].nullable).toBe(true);
      expect(result.columns[1].nullable).toBe(true);
    });
  });

  describe('Thousand separator handling', () => {
    it('should detect integers with comma thousand separators', () => {
      const input: InferenceInput = {
        headers: ['amount'],
        sampleRows: [{ amount: '1,000' }, { amount: '2,500' }, { amount: '10,000,000' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.INTEGER);
    });

    it('should detect decimals with comma thousand separators', () => {
      const input: InferenceInput = {
        headers: ['price'],
        sampleRows: [{ price: '1,234.56' }, { price: '9,999.99' }, { price: '100,000.00' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.DECIMAL);
    });

    it('should detect numbers with space thousand separators', () => {
      const input: InferenceInput = {
        headers: ['value'],
        sampleRows: [{ value: '1 000' }, { value: '2 500' }, { value: '10 000 000' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.INTEGER);
    });
  });

  describe('Currency symbol handling', () => {
    it('should treat currency values as TEXT', () => {
      const input: InferenceInput = {
        headers: ['price'],
        sampleRows: [{ price: '$100.00' }, { price: '$250.50' }, { price: '$1,000.00' }],
      };

      const result = engine.inferSchema(input);

      // Currency values should remain TEXT (user can manually convert)
      expect(result.columns[0].inferredType).toBe(DataType.TEXT);
    });

    it('should treat Euro currency values as TEXT', () => {
      const input: InferenceInput = {
        headers: ['amount'],
        sampleRows: [{ amount: '€100' }, { amount: '€250.50' }, { amount: '€1,000' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.TEXT);
    });

    it('should treat mixed currency symbols as TEXT', () => {
      const input: InferenceInput = {
        headers: ['value'],
        sampleRows: [{ value: '$100' }, { value: '€200' }, { value: '£300' }],
      };

      const result = engine.inferSchema(input);

      expect(result.columns[0].inferredType).toBe(DataType.TEXT);
    });
  });
});
