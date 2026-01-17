# Task 3.2: Schema Inference Engine

## Summary

Implement a schema inference engine that analyzes CSV data and determines appropriate data types for each column.

## Type

`domain`

## Priority

**Critical** - Required for intelligent data import

## Description

The schema inference engine examines sample data from CSV files and determines the most appropriate data type for each column. It should be smart enough to handle common patterns while remaining configurable for edge cases.

### Inference Strategy

1. **Sampling**: Analyze a representative sample (not entire file)
2. **Type Detection**: For each value, determine all compatible types
3. **Type Selection**: Choose the most specific type that fits all values
4. **Confidence**: Report confidence level for each inference

### Type Detection Rules

| Pattern | Type |
|---------|------|
| Empty, null, "null", "NULL", "", "N/A" | Null (doesn't affect type) |
| "true", "false", "yes", "no", "1", "0" (case-insensitive) | BOOLEAN |
| Integer without decimal | INTEGER |
| Number with decimal | DECIMAL |
| YYYY-MM-DD | DATE |
| ISO 8601 datetime | TIMESTAMP |
| Everything else | TEXT |

## Acceptance Criteria

- [ ] `SchemaInferenceEngine` exists in `src/domain/data-management/services/`
- [ ] `inferSchema(data: InferenceInput): InferredSchema` method
- [ ] `InferenceInput` type:
  - `headers: string[]`
  - `sampleRows: Record<string, string>[]`
  - `options?: InferenceOptions`
- [ ] `InferenceOptions` type:
  - `sampleSize?: number` (default: 1000)
  - `nullValues?: string[]` (values to treat as null)
  - `dateFormats?: string[]` (additional date formats to recognize)
  - `strictMode?: boolean` (any ambiguity → TEXT)
- [ ] `InferredSchema` type:
  - `columns: InferredColumn[]`
- [ ] `InferredColumn` type:
  - `name: string`
  - `inferredType: DataType`
  - `nullable: boolean` (true if any nulls found)
  - `confidence: number` (0-1, how confident is the inference)
  - `sampleValues: string[]` (representative samples)
  - `alternativeTypes: DataType[]` (other possible types)
- [ ] Type inference priority: BOOLEAN > INTEGER > DECIMAL > DATE > TIMESTAMP > TEXT
- [ ] ENUM type detection for low-cardinality columns:
  ```typescript
  // If unique values < 100 and is TEXT type, suggest ENUM as alternative
  if (uniqueValues.size < 100 && inferredType === 'TEXT') {
    alternativeTypes.push({
      type: 'ENUM',
      values: [...uniqueValues],
      confidence: 0.8
    });
  }
  ```
  - DuckDB ENUM provides: smaller memory footprint, faster comparisons, natural ordering
- [ ] DECIMAL precision detection:
  ```typescript
  // Detect decimal precision from sample
  const maxPrecision = samples.reduce((max, val) => {
    const [, decimals] = val.split('.');
    return Math.max(max, decimals?.length || 0);
  }, 0);

  // Use DECIMAL(18, maxPrecision) for exact arithmetic
  // instead of DOUBLE which can have floating point issues
  ```
- [ ] DuckDB-specific type mapping:
  | Inferred Type | DuckDB Type | When to Use |
  |---------------|-------------|-------------|
  | INTEGER | INTEGER | Values fit in 32-bit |
  | INTEGER | BIGINT | Values exceed 32-bit |
  | DECIMAL | DECIMAL(p,s) | Exact arithmetic needed (financial) |
  | DECIMAL | DOUBLE | Large range, precision less critical |
  | TIMESTAMP | TIMESTAMPTZ | Timezone-aware data |
- [ ] Null handling:
  - Null values don't affect type inference
  - Column is marked nullable if any nulls present
  - All-null column defaults to TEXT with low confidence
- [ ] Numeric inference:
  - Leading zeros preserved → TEXT (could be ID, zip code)
  - Scientific notation → DECIMAL
  - Thousand separators → attempt DECIMAL, fall back to TEXT
  - Currency symbols → TEXT (user can configure later)
- [ ] Date/Time inference:
  - ISO 8601 formats are primary
  - Common US/EU formats detected (MM/DD/YYYY, DD/MM/YYYY)
  - Ambiguous dates (e.g., 01/02/03) → TEXT with alternatives
- [ ] Confidence calculation:
  - 1.0: All values match type perfectly
  - 0.8-0.99: Most values match, some nulls
  - 0.5-0.79: Ambiguous, multiple types possible
  - <0.5: High uncertainty, TEXT recommended
- [ ] Unit tests cover:
  - Each data type detection
  - Mixed type columns
  - Null handling
  - Edge cases (empty column, all nulls, leading zeros)
  - Confidence calculation

## Inference Algorithm

```
For each column:
  possibleTypes = [BOOLEAN, INTEGER, DECIMAL, DATE, TIMESTAMP, TEXT]
  nullCount = 0

  For each sample value:
    If isNull(value):
      nullCount++
      continue

    valueTypes = detectTypes(value)
    possibleTypes = intersection(possibleTypes, valueTypes)

  finalType = mostSpecific(possibleTypes)
  confidence = calculateConfidence(possibleTypes, nullCount, sampleSize)
  nullable = nullCount > 0
```

## Type Specificity Order

From most to least specific:
1. BOOLEAN (most restrictive)
2. INTEGER
3. DECIMAL
4. DATE
5. TIMESTAMP
6. TEXT (accepts anything)

## Out of Scope

- Schema persistence (handled by Table entity)
- UI for schema editing (Task 3.5)
- Custom type definitions
- Complex nested types

## Dependencies

- Task 2.3 (DataType value object)

## Labels

`phase-3`, `domain`, `inference`, `critical`
