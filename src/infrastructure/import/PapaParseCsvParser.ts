import Papa from 'papaparse';

import type {
  CsvParserService,
  FileValidation,
  ParsedRow,
  ParseError,
  ParseOptions,
  ParseResult,
  StreamParseOptions,
} from '@application/ports/CsvParserService';
import { DEFAULT_CHUNK_SIZE, MAX_FILE_SIZE } from '@application/ports/CsvParserService';

/**
 * Possible delimiters to detect
 */
const DELIMITERS = [',', ';', '\t', '|'];

/**
 * Generate column headers when none are present
 */
function generateHeaders(columnCount: number): string[] {
  return Array.from({ length: columnCount }, (_, i) => `Column${i + 1}`);
}

/**
 * Convert Papa Parse error to our ParseError type
 */
function convertError(error: Papa.ParseError): ParseError {
  let type: ParseError['type'] = 'other';

  if (error.code === 'UndetectableDelimiter') {
    type = 'delimiter';
  } else if (error.code === 'MissingQuotes' || error.code === 'InvalidQuotes') {
    type = 'quote';
  } else if (error.code === 'TooManyFields' || error.code === 'TooFewFields') {
    type = 'field-count';
  }

  return {
    row: (error.row ?? 0) + 1, // Convert to 1-based
    message: error.message,
    type,
  };
}

/**
 * Strip UTF-8 BOM if present
 */
function stripBOM(content: string): string {
  if (content.charCodeAt(0) === 0xfeff) {
    return content.slice(1);
  }
  return content;
}

/**
 * Papa Parse implementation of CsvParserService
 */
export class PapaParseCsvParser implements CsvParserService {
  validateFile(file: File, maxSize: number = MAX_FILE_SIZE): FileValidation {
    if (file.size === 0) {
      return {
        valid: false,
        error: 'File is empty',
        errorType: 'empty',
      };
    }

    if (file.size > maxSize) {
      const maxMB = Math.round(maxSize / (1024 * 1024));
      return {
        valid: false,
        error: `File too large. Maximum size is ${maxMB}MB.`,
        errorType: 'too-large',
      };
    }

    // Check file type
    const validTypes = ['text/csv', 'text/plain', 'application/csv', 'application/vnd.ms-excel'];
    const validExtensions = ['.csv', '.txt'];

    const hasValidType = validTypes.includes(file.type) || file.type === '';
    const hasValidExtension = validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext));

    if (!hasValidType && !hasValidExtension) {
      return {
        valid: false,
        error: 'Invalid file type. Please upload a CSV file.',
        errorType: 'invalid-type',
      };
    }

    return { valid: true };
  }

  detectDelimiter(sample: string): string {
    const cleanSample = stripBOM(sample);

    // Count occurrences of each delimiter in the first few lines
    const lines = cleanSample.split('\n').slice(0, 10);
    const counts = new Map<string, number[]>();

    for (const delimiter of DELIMITERS) {
      counts.set(
        delimiter,
        lines.map((line) => (line.match(new RegExp(`\\${delimiter}`, 'g')) || []).length)
      );
    }

    // Find delimiter with most consistent count across lines
    let bestDelimiter = ',';
    let bestScore = -1;

    for (const [delimiter, lineCounts] of counts) {
      if (lineCounts.length === 0) continue;

      const nonZeroCounts = lineCounts.filter((c) => c > 0);
      if (nonZeroCounts.length === 0) continue;

      // Score based on consistency and count
      const avg = nonZeroCounts.reduce((a, b) => a + b, 0) / nonZeroCounts.length;
      const variance =
        nonZeroCounts.reduce((sum, c) => sum + Math.pow(c - avg, 2), 0) / nonZeroCounts.length;
      const consistency = variance < 1 ? 1 : 1 / variance;
      const score = avg * consistency * (nonZeroCounts.length / lineCounts.length);

      if (score > bestScore) {
        bestScore = score;
        bestDelimiter = delimiter;
      }
    }

    return bestDelimiter;
  }

  parseString(content: string, options?: ParseOptions): ParseResult {
    const cleanContent = stripBOM(content);
    const delimiter = options?.delimiter ?? this.detectDelimiter(cleanContent);
    const hasHeader = options?.hasHeader ?? true;

    const result = Papa.parse<string[]>(cleanContent, {
      delimiter,
      header: false,
      skipEmptyLines: options?.skipEmptyLines ?? true,
      preview: options?.maxRows ? options.maxRows + (hasHeader ? 1 : 0) : undefined,
    });

    const errors = result.errors.map(convertError);
    let headers: string[];
    let dataRows: string[][];

    if (hasHeader && result.data.length > 0) {
      headers = result.data[0].map((h) => h.trim() || `Column${result.data[0].indexOf(h) + 1}`);
      dataRows = result.data.slice(1);
    } else {
      const maxColumns = Math.max(...result.data.map((row) => row.length), 0);
      headers = generateHeaders(maxColumns);
      dataRows = result.data;
    }

    // Convert to key-value objects
    const rows = dataRows.map((row) => {
      const obj: Record<string, string> = {};
      headers.forEach((header, i) => {
        obj[header] = row[i] ?? '';
      });
      return obj;
    });

    return {
      headers,
      rows,
      totalRows: rows.length,
      errors,
      delimiter,
      hasHeader,
    };
  }

  async parse(file: File, options?: ParseOptions): Promise<ParseResult> {
    const hasHeader = options?.hasHeader ?? true;
    const maxRows = options?.maxRows;
    const onProgress = options?.onProgress;
    const totalBytes = file.size;

    return new Promise((resolve, reject) => {
      let headers: string[] | null = null;
      const rows: Record<string, string>[] = [];
      const errors: ParseError[] = [];
      let rowCount = 0;
      let detectedDelimiter = ',';

      Papa.parse(file, {
        delimiter: options?.delimiter,
        header: false,
        skipEmptyLines: options?.skipEmptyLines ?? true,
        worker: true, // Use Web Worker to avoid blocking main thread
        chunk: (results: Papa.ParseResult<string[]>, parser) => {
          // Capture delimiter from first chunk
          if (results.meta.delimiter) {
            detectedDelimiter = results.meta.delimiter;
          }

          for (const row of results.data) {
            // Handle headers
            if (!headers) {
              if (hasHeader) {
                headers = row.map((h, i) => h.trim() || `Column${i + 1}`);
                continue;
              } else {
                headers = generateHeaders(row.length);
              }
            }

            // Check max rows limit
            if (maxRows && rowCount >= maxRows) {
              parser.abort();
              return;
            }

            // Convert to object
            const obj: Record<string, string> = {};
            headers.forEach((header, i) => {
              obj[header] = row[i] ?? '';
            });
            rows.push(obj);
            rowCount++;
          }

          // Collect errors
          for (const error of results.errors) {
            errors.push(convertError(error));
          }

          // Report progress
          if (onProgress && results.meta.cursor) {
            const bytesProcessed = results.meta.cursor;
            onProgress({
              bytesProcessed,
              totalBytes,
              percentage: Math.round((bytesProcessed / totalBytes) * 100),
              rowsParsed: rowCount,
            });
          }
        },
        complete: () => {
          // Final progress update
          if (onProgress) {
            onProgress({
              bytesProcessed: totalBytes,
              totalBytes,
              percentage: 100,
              rowsParsed: rowCount,
            });
          }

          resolve({
            headers: headers ?? [],
            rows,
            totalRows: rowCount,
            errors,
            delimiter: detectedDelimiter,
            hasHeader,
          });
        },
        error: (error: Error) => {
          reject(error);
        },
      });
    });
  }

  async *parseStream(file: File, options?: StreamParseOptions): AsyncIterable<ParsedRow[]> {
    const chunkSize = options?.chunkSize ?? DEFAULT_CHUNK_SIZE;
    const totalBytes = file.size;
    let bytesProcessed = 0;
    let rowIndex = 0;
    let headers: string[] | null = null;
    const hasHeader = options?.hasHeader ?? true;

    // Create a promise-based chunk parser
    const parseChunks = (): AsyncIterable<ParsedRow[]> => {
      return {
        [Symbol.asyncIterator](): AsyncIterator<ParsedRow[]> {
          let resolveNext: ((value: IteratorResult<ParsedRow[]>) => void) | null = null;
          let buffer: ParsedRow[] = [];
          let done = false;

          Papa.parse(file, {
            delimiter: options?.delimiter,
            header: false,
            skipEmptyLines: options?.skipEmptyLines ?? true,
            worker: true,
            chunk: (results: Papa.ParseResult<string[]>, parser) => {
              for (const row of results.data) {
                if (!headers) {
                  if (hasHeader) {
                    headers = row.map((h, i) => h.trim() || `Column${i + 1}`);
                    continue;
                  } else {
                    headers = generateHeaders(row.length);
                  }
                }

                const data: Record<string, string> = {};
                headers.forEach((header, i) => {
                  data[header] = row[i] ?? '';
                });

                const parsedRow: ParsedRow = {
                  index: rowIndex++,
                  data,
                };

                // Check for errors for this row
                const rowError = results.errors.find((e) => e.row === rowIndex - 1);
                if (rowError) {
                  parsedRow.error = convertError(rowError);
                }

                buffer.push(parsedRow);

                if (buffer.length >= chunkSize) {
                  const chunk = buffer;
                  buffer = [];

                  if (resolveNext) {
                    resolveNext({ value: chunk, done: false });
                    resolveNext = null;
                  }

                  // Pause parser until next() is called
                  parser.pause();
                }
              }

              // Update progress
              bytesProcessed = results.meta.cursor;
              if (options?.onProgress) {
                options.onProgress({
                  bytesProcessed,
                  totalBytes,
                  percentage: Math.round((bytesProcessed / totalBytes) * 100),
                  rowsParsed: rowIndex,
                });
              }
            },
            complete: () => {
              done = true;
              if (resolveNext) {
                if (buffer.length > 0) {
                  resolveNext({ value: buffer, done: false });
                } else {
                  resolveNext({ value: undefined as unknown as ParsedRow[], done: true });
                }
                resolveNext = null;
              }
            },
            error: (error: Error) => {
              if (resolveNext) {
                resolveNext({ value: undefined as unknown as ParsedRow[], done: true });
              }
              console.error('Parse error:', error);
            },
          });

          return {
            next(): Promise<IteratorResult<ParsedRow[]>> {
              return new Promise((resolve) => {
                if (buffer.length >= chunkSize) {
                  const chunk = buffer;
                  buffer = [];
                  resolve({ value: chunk, done: false });
                } else if (done) {
                  if (buffer.length > 0) {
                    const chunk = buffer;
                    buffer = [];
                    resolve({ value: chunk, done: false });
                  } else {
                    resolve({ value: undefined as unknown as ParsedRow[], done: true });
                  }
                } else {
                  resolveNext = resolve;
                }
              });
            },
          };
        },
      };
    };

    yield* parseChunks();
  }
}

/**
 * Singleton instance
 */
let instance: PapaParseCsvParser | null = null;

/**
 * Get the singleton CSV parser instance
 */
export function getCsvParser(): CsvParserService {
  if (!instance) {
    instance = new PapaParseCsvParser();
  }
  return instance;
}
