/**
 * CSV Parser Service interface
 * Defines the contract for parsing CSV files
 */

/**
 * Options for parsing CSV files
 */
export interface ParseOptions {
  /** Field delimiter (default: auto-detect) */
  delimiter?: string;
  /** Whether the first row contains headers (default: true) */
  hasHeader?: boolean;
  /** Whether to skip empty lines (default: true) */
  skipEmptyLines?: boolean;
  /** Maximum number of rows to parse (for sampling/preview) */
  maxRows?: number;
  /** Text encoding (default: UTF-8) */
  encoding?: string;
  /** Progress callback for large files */
  onProgress?: (progress: ParseProgress) => void;
}

/**
 * Options for streaming CSV parsing
 */
export interface StreamParseOptions extends ParseOptions {
  /** Number of rows per chunk */
  chunkSize?: number;
  /** Progress callback */
  onProgress?: (progress: ParseProgress) => void;
}

/**
 * Progress information during parsing
 */
export interface ParseProgress {
  /** Bytes processed so far */
  bytesProcessed: number;
  /** Total bytes in file */
  totalBytes: number;
  /** Percentage complete (0-100) */
  percentage: number;
  /** Rows parsed so far */
  rowsParsed: number;
}

/**
 * Error encountered during parsing
 */
export interface ParseError {
  /** Row number where error occurred (1-based) */
  row: number;
  /** Error message */
  message: string;
  /** Type of error */
  type: 'delimiter' | 'quote' | 'encoding' | 'field-count' | 'other';
}

/**
 * Result of parsing a CSV file
 */
export interface ParseResult {
  /** Column headers (either from file or generated) */
  headers: string[];
  /** Parsed rows as key-value objects (all values are strings) */
  rows: Record<string, string>[];
  /** Total number of rows parsed */
  totalRows: number;
  /** Errors encountered during parsing */
  errors: ParseError[];
  /** Detected or configured delimiter */
  delimiter: string;
  /** Whether headers were detected/used */
  hasHeader: boolean;
}

/**
 * A single parsed row for streaming
 */
export interface ParsedRow {
  /** Row index (0-based) */
  index: number;
  /** Row data as key-value object */
  data: Record<string, string>;
  /** Any error for this row */
  error?: ParseError;
}

/**
 * File validation result
 */
export interface FileValidation {
  /** Whether the file is valid */
  valid: boolean;
  /** Error message if invalid */
  error?: string;
  /** Error type if invalid */
  errorType?: 'too-large' | 'invalid-type' | 'empty';
}

/**
 * CSV Parser Service interface
 * Provides methods for parsing CSV files and strings
 */
export interface CsvParserService {
  /**
   * Parse a CSV file completely
   * @param file The file to parse
   * @param options Parsing options
   * @returns Promise resolving to parse result
   */
  parse(file: File, options?: ParseOptions): Promise<ParseResult>;

  /**
   * Parse a CSV string synchronously
   * @param content The CSV content as string
   * @param options Parsing options
   * @returns Parse result
   */
  parseString(content: string, options?: ParseOptions): ParseResult;

  /**
   * Parse a CSV file as a stream (for large files)
   * @param file The file to parse
   * @param options Streaming parse options
   * @returns Async iterable of parsed rows
   */
  parseStream(file: File, options?: StreamParseOptions): AsyncIterable<ParsedRow[]>;

  /**
   * Detect the delimiter used in a CSV sample
   * @param sample Sample of CSV content
   * @returns Detected delimiter character
   */
  detectDelimiter(sample: string): string;

  /**
   * Validate a file before parsing
   * @param file The file to validate
   * @param maxSize Maximum allowed file size in bytes
   * @returns Validation result
   */
  validateFile(file: File, maxSize?: number): FileValidation;
}

/**
 * Maximum file size allowed for import (50MB)
 */
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

/**
 * Default sample size for preview (1000 rows)
 */
export const DEFAULT_SAMPLE_SIZE = 1000;

/**
 * Chunk size for streaming large files
 */
export const DEFAULT_CHUNK_SIZE = 10000;
