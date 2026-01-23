/**
 * Guard class for validating invariants and arguments.
 * Provides static methods for common validation patterns.
 */

/**
 * Error thrown when a null or undefined argument is provided
 */
export class ArgumentNullError extends Error {
  constructor(argumentName: string) {
    super(`Argument '${argumentName}' cannot be null or undefined`);
    this.name = 'ArgumentNullError';
  }
}

/**
 * Error thrown when an empty string argument is provided
 */
export class ArgumentEmptyError extends Error {
  constructor(argumentName: string) {
    super(`Argument '${argumentName}' cannot be empty`);
    this.name = 'ArgumentEmptyError';
  }
}

/**
 * Error thrown when an argument is out of range
 */
export class ArgumentOutOfRangeError extends Error {
  constructor(argumentName: string, min?: number, max?: number) {
    const rangeMsg =
      min !== undefined && max !== undefined
        ? ` (must be between ${min} and ${max})`
        : min !== undefined
          ? ` (must be at least ${min})`
          : max !== undefined
            ? ` (must be at most ${max})`
            : '';
    super(`Argument '${argumentName}' is out of range${rangeMsg}`);
    this.name = 'ArgumentOutOfRangeError';
  }
}

/**
 * Error thrown when an argument doesn't match expected format
 */
export class ArgumentFormatError extends Error {
  constructor(argumentName: string, expectedFormat: string) {
    super(`Argument '${argumentName}' has invalid format. Expected: ${expectedFormat}`);
    this.name = 'ArgumentFormatError';
  }
}

/**
 * Guard class with static validation methods.
 * Use these to validate domain invariants and method arguments.
 */
export class Guard {
  /**
   * Ensure a value is not null or undefined
   */
  static againstNullOrUndefined<T>(
    value: T | null | undefined,
    argumentName: string
  ): asserts value is T {
    if (value === null || value === undefined) {
      throw new ArgumentNullError(argumentName);
    }
  }

  /**
   * Ensure a string is not empty (after trimming)
   */
  static againstEmpty(
    value: string | null | undefined,
    argumentName: string
  ): asserts value is string {
    Guard.againstNullOrUndefined(value, argumentName);
    if (value.trim().length === 0) {
      throw new ArgumentEmptyError(argumentName);
    }
  }

  /**
   * Ensure a string has minimum length
   */
  static againstTooShort(value: string, minLength: number, argumentName: string): void {
    if (value.length < minLength) {
      throw new ArgumentOutOfRangeError(argumentName, minLength, undefined);
    }
  }

  /**
   * Ensure a string doesn't exceed maximum length
   */
  static againstTooLong(value: string, maxLength: number, argumentName: string): void {
    if (value.length > maxLength) {
      throw new ArgumentOutOfRangeError(argumentName, undefined, maxLength);
    }
  }

  /**
   * Ensure a string length is within bounds
   */
  static againstOutOfRange(
    value: string,
    minLength: number,
    maxLength: number,
    argumentName: string
  ): void {
    if (value.length < minLength || value.length > maxLength) {
      throw new ArgumentOutOfRangeError(argumentName, minLength, maxLength);
    }
  }

  /**
   * Ensure a number is within bounds
   */
  static againstNumberOutOfRange(
    value: number,
    min: number,
    max: number,
    argumentName: string
  ): void {
    if (value < min || value > max) {
      throw new ArgumentOutOfRangeError(argumentName, min, max);
    }
  }

  /**
   * Ensure a number is not negative
   */
  static againstNegative(value: number, argumentName: string): void {
    if (value < 0) {
      throw new ArgumentOutOfRangeError(argumentName, 0, undefined);
    }
  }

  /**
   * Ensure a string matches a regex pattern
   */
  static againstInvalidFormat(
    value: string,
    pattern: RegExp,
    argumentName: string,
    formatDescription: string
  ): void {
    if (!pattern.test(value)) {
      throw new ArgumentFormatError(argumentName, formatDescription);
    }
  }

  /**
   * Ensure an array is not empty
   */
  static againstEmptyArray<T>(value: T[], argumentName: string): void {
    if (value.length === 0) {
      throw new ArgumentEmptyError(argumentName);
    }
  }

  /**
   * Ensure all items in an array are unique (by a key function)
   */
  static againstDuplicates<T, K>(items: T[], keyFn: (item: T) => K, argumentName: string): void {
    const seen = new Set<K>();
    for (const item of items) {
      const key = keyFn(item);
      if (seen.has(key)) {
        throw new Error(`Duplicate item found in '${argumentName}'`);
      }
      seen.add(key);
    }
  }

  /**
   * Combine multiple validation results
   */
  static combine(results: Array<{ valid: boolean; message?: string }>): {
    valid: boolean;
    messages: string[];
  } {
    const messages: string[] = [];
    for (const result of results) {
      if (!result.valid && result.message) {
        messages.push(result.message);
      }
    }
    return {
      valid: messages.length === 0,
      messages,
    };
  }
}
