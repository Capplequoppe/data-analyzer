import { describe, it, expect, beforeEach } from 'vitest';

import { MAX_FILE_SIZE } from '@application/ports/CsvParserService';

import { PapaParseCsvParser } from '../PapaParseCsvParser';

describe('PapaParseCsvParser', () => {
  let parser: PapaParseCsvParser;

  beforeEach(() => {
    parser = new PapaParseCsvParser();
  });

  describe('detectDelimiter', () => {
    it('should detect comma delimiter', () => {
      const sample = 'a,b,c\n1,2,3\n4,5,6';
      expect(parser.detectDelimiter(sample)).toBe(',');
    });

    it('should detect semicolon delimiter', () => {
      const sample = 'a;b;c\n1;2;3\n4;5;6';
      expect(parser.detectDelimiter(sample)).toBe(';');
    });

    it('should detect tab delimiter', () => {
      const sample = 'a\tb\tc\n1\t2\t3\n4\t5\t6';
      expect(parser.detectDelimiter(sample)).toBe('\t');
    });

    it('should detect pipe delimiter', () => {
      const sample = 'a|b|c\n1|2|3\n4|5|6';
      expect(parser.detectDelimiter(sample)).toBe('|');
    });

    it('should default to comma for ambiguous content', () => {
      const sample = 'just some text\nno delimiters here';
      expect(parser.detectDelimiter(sample)).toBe(',');
    });
  });

  describe('parseString', () => {
    it('should parse basic CSV with headers', () => {
      const csv = 'name,age,city\nAlice,30,NYC\nBob,25,LA';
      const result = parser.parseString(csv);

      expect(result.headers).toEqual(['name', 'age', 'city']);
      expect(result.rows).toHaveLength(2);
      expect(result.rows[0]).toEqual({ name: 'Alice', age: '30', city: 'NYC' });
      expect(result.rows[1]).toEqual({ name: 'Bob', age: '25', city: 'LA' });
      expect(result.totalRows).toBe(2);
      expect(result.errors).toHaveLength(0);
    });

    it('should parse CSV without headers', () => {
      const csv = 'Alice,30,NYC\nBob,25,LA';
      const result = parser.parseString(csv, { hasHeader: false });

      expect(result.headers).toEqual(['Column1', 'Column2', 'Column3']);
      expect(result.rows).toHaveLength(2);
      expect(result.rows[0]).toEqual({ Column1: 'Alice', Column2: '30', Column3: 'NYC' });
    });

    it('should handle quoted fields', () => {
      const csv = 'name,description\nAlice,"Hello, World"\nBob,"Line1\nLine2"';
      const result = parser.parseString(csv);

      expect(result.rows[0]).toEqual({ name: 'Alice', description: 'Hello, World' });
      expect(result.rows[1]).toEqual({ name: 'Bob', description: 'Line1\nLine2' });
    });

    it('should handle escaped quotes', () => {
      const csv = 'name,quote\nAlice,"He said ""Hello"""\nBob,"Test"';
      const result = parser.parseString(csv);

      expect(result.rows[0].quote).toBe('He said "Hello"');
    });

    it('should handle empty fields', () => {
      const csv = 'a,b,c\n1,,3\n,,';
      const result = parser.parseString(csv);

      expect(result.rows[0]).toEqual({ a: '1', b: '', c: '3' });
      expect(result.rows[1]).toEqual({ a: '', b: '', c: '' });
    });

    it('should skip empty lines when configured', () => {
      const csv = 'name,age\nAlice,30\n\nBob,25\n';
      const result = parser.parseString(csv, { skipEmptyLines: true });

      expect(result.rows).toHaveLength(2);
    });

    it('should respect maxRows option', () => {
      const csv = 'name\nAlice\nBob\nCharlie\nDavid\nEve';
      const result = parser.parseString(csv, { maxRows: 2 });

      expect(result.rows).toHaveLength(2);
      expect(result.rows[0].name).toBe('Alice');
      expect(result.rows[1].name).toBe('Bob');
    });

    it('should use specified delimiter', () => {
      const csv = 'name;age\nAlice;30\nBob;25';
      const result = parser.parseString(csv, { delimiter: ';' });

      expect(result.headers).toEqual(['name', 'age']);
      expect(result.rows[0]).toEqual({ name: 'Alice', age: '30' });
      expect(result.delimiter).toBe(';');
    });

    it('should handle Windows line endings (CRLF)', () => {
      const csv = 'name,age\r\nAlice,30\r\nBob,25';
      const result = parser.parseString(csv);

      expect(result.rows).toHaveLength(2);
      expect(result.rows[0].name).toBe('Alice');
    });

    it('should strip UTF-8 BOM', () => {
      const bom = '\uFEFF';
      const csv = `${bom}name,age\nAlice,30`;
      const result = parser.parseString(csv);

      expect(result.headers).toEqual(['name', 'age']);
    });

    it('should handle empty header names', () => {
      const csv = 'name,,city\nAlice,30,NYC';
      const result = parser.parseString(csv);

      expect(result.headers).toEqual(['name', 'Column2', 'city']);
    });

    it('should handle inconsistent column counts', () => {
      const csv = 'a,b,c\n1,2\n3,4,5,6';
      const result = parser.parseString(csv);

      expect(result.rows[0]).toEqual({ a: '1', b: '2', c: '' });
      // Extra columns are ignored by Papa Parse when there's no header for them
    });

    it('should parse empty file', () => {
      const csv = '';
      const result = parser.parseString(csv);

      expect(result.rows).toHaveLength(0);
      expect(result.headers).toHaveLength(0);
    });

    it('should parse header-only file', () => {
      const csv = 'name,age,city';
      const result = parser.parseString(csv);

      expect(result.headers).toEqual(['name', 'age', 'city']);
      expect(result.rows).toHaveLength(0);
    });
  });

  describe('validateFile', () => {
    const createMockFile = (name: string, size: number, type: string): File => {
      const content = new Array(size).fill('a').join('');
      return new File([content], name, { type });
    };

    it('should accept valid CSV file', () => {
      const file = createMockFile('data.csv', 1000, 'text/csv');
      const result = parser.validateFile(file);

      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should accept file with no MIME type but .csv extension', () => {
      const file = createMockFile('data.csv', 1000, '');
      const result = parser.validateFile(file);

      expect(result.valid).toBe(true);
    });

    it('should reject empty file', () => {
      const file = createMockFile('empty.csv', 0, 'text/csv');
      const result = parser.validateFile(file);

      expect(result.valid).toBe(false);
      expect(result.errorType).toBe('empty');
    });

    it('should reject file exceeding max size', () => {
      const file = createMockFile('large.csv', MAX_FILE_SIZE + 1, 'text/csv');
      const result = parser.validateFile(file);

      expect(result.valid).toBe(false);
      expect(result.errorType).toBe('too-large');
      expect(result.error).toContain('50MB');
    });

    it('should reject file with custom max size', () => {
      const file = createMockFile('medium.csv', 2000, 'text/csv');
      const result = parser.validateFile(file, 1000);

      expect(result.valid).toBe(false);
      expect(result.errorType).toBe('too-large');
    });

    it('should reject invalid file type', () => {
      const file = createMockFile('data.jpg', 1000, 'image/jpeg');
      const result = parser.validateFile(file);

      expect(result.valid).toBe(false);
      expect(result.errorType).toBe('invalid-type');
    });

    it('should accept .txt extension', () => {
      const file = createMockFile('data.txt', 1000, 'text/plain');
      const result = parser.validateFile(file);

      expect(result.valid).toBe(true);
    });
  });

  describe('parse (async)', () => {
    const createFileFromString = (content: string, name = 'test.csv'): File => {
      return new File([content], name, { type: 'text/csv' });
    };

    it('should parse file asynchronously', async () => {
      const csv = 'name,age\nAlice,30\nBob,25';
      const file = createFileFromString(csv);
      const result = await parser.parse(file);

      expect(result.headers).toEqual(['name', 'age']);
      expect(result.rows).toHaveLength(2);
    });

    it('should pass options through', async () => {
      const csv = 'name;age\nAlice;30';
      const file = createFileFromString(csv);
      const result = await parser.parse(file, { delimiter: ';' });

      expect(result.delimiter).toBe(';');
    });
  });
});
