/**
 * Result type for operations that can fail in expected ways.
 * Use this instead of throwing exceptions for domain validation errors.
 */

/**
 * Successful result containing a value
 */
export interface SuccessResult<T> {
  readonly success: true;
  readonly value: T;
}

/**
 * Failed result containing an error
 */
export interface FailureResult<E> {
  readonly success: false;
  readonly error: E;
}

/**
 * Result type - either success with value or failure with error
 */
export type Result<T, E = Error> = SuccessResult<T> | FailureResult<E>;

/**
 * Result factory functions
 */
export const Result = {
  /**
   * Create a successful result
   */
  ok<T>(value: T): SuccessResult<T> {
    return { success: true, value };
  },

  /**
   * Create a failed result
   */
  fail<E>(error: E): FailureResult<E> {
    return { success: false, error };
  },

  /**
   * Check if a result is successful
   */
  isOk<T, E>(result: Result<T, E>): result is SuccessResult<T> {
    return result.success === true;
  },

  /**
   * Check if a result is a failure
   */
  isFail<T, E>(result: Result<T, E>): result is FailureResult<E> {
    return result.success === false;
  },

  /**
   * Unwrap a result, throwing if it's a failure
   */
  unwrap<T, E>(result: Result<T, E>): T {
    if (result.success) {
      return result.value;
    }
    throw result.error;
  },

  /**
   * Unwrap a result with a default value if it's a failure
   */
  unwrapOr<T, E>(result: Result<T, E>, defaultValue: T): T {
    if (result.success) {
      return result.value;
    }
    return defaultValue;
  },

  /**
   * Map over a successful result
   */
  map<T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E> {
    if (result.success) {
      return Result.ok(fn(result.value));
    }
    return result;
  },

  /**
   * FlatMap (chain) over a successful result
   */
  flatMap<T, U, E>(result: Result<T, E>, fn: (value: T) => Result<U, E>): Result<U, E> {
    if (result.success) {
      return fn(result.value);
    }
    return result;
  },

  /**
   * Map over a failed result's error
   */
  mapError<T, E, F>(result: Result<T, E>, fn: (error: E) => F): Result<T, F> {
    if (result.success) {
      return result;
    }
    return Result.fail(fn(result.error));
  },

  /**
   * Combine multiple results into a single result containing an array
   */
  combine<T, E>(results: Result<T, E>[]): Result<T[], E> {
    const values: T[] = [];
    for (const result of results) {
      if (!result.success) {
        return result;
      }
      values.push(result.value);
    }
    return Result.ok(values);
  },

  /**
   * Try to execute a function, catching any thrown errors
   */
  try<T>(fn: () => T): Result<T, Error> {
    try {
      return Result.ok(fn());
    } catch (error) {
      return Result.fail(error instanceof Error ? error : new Error(String(error)));
    }
  },

  /**
   * Try to execute an async function, catching any thrown errors
   */
  async tryAsync<T>(fn: () => Promise<T>): Promise<Result<T, Error>> {
    try {
      return Result.ok(await fn());
    } catch (error) {
      return Result.fail(error instanceof Error ? error : new Error(String(error)));
    }
  },
} as const;
