import { describe, it, expect } from 'vitest';

import { Result } from '../Result';

describe('Result', () => {
  describe('ok', () => {
    it('should create a success result', () => {
      const result = Result.ok(42);
      expect(result.success).toBe(true);
      expect(result.value).toBe(42);
    });
  });

  describe('fail', () => {
    it('should create a failure result', () => {
      const error = new Error('Something went wrong');
      const result = Result.fail(error);
      expect(result.success).toBe(false);
      expect(result.error).toBe(error);
    });

    it('should work with custom error types', () => {
      class CustomError {
        constructor(public code: string) {}
      }
      const result = Result.fail(new CustomError('E001'));
      expect(result.success).toBe(false);
      expect(result.error.code).toBe('E001');
    });
  });

  describe('isOk', () => {
    it('should return true for success result', () => {
      const result = Result.ok('value');
      expect(Result.isOk(result)).toBe(true);
    });

    it('should return false for failure result', () => {
      const result = Result.fail(new Error('error'));
      expect(Result.isOk(result)).toBe(false);
    });
  });

  describe('isFail', () => {
    it('should return false for success result', () => {
      const result = Result.ok('value');
      expect(Result.isFail(result)).toBe(false);
    });

    it('should return true for failure result', () => {
      const result = Result.fail(new Error('error'));
      expect(Result.isFail(result)).toBe(true);
    });
  });

  describe('unwrap', () => {
    it('should return value for success result', () => {
      const result = Result.ok(42);
      expect(Result.unwrap(result)).toBe(42);
    });

    it('should throw error for failure result', () => {
      const error = new Error('test error');
      const result = Result.fail(error);
      expect(() => Result.unwrap(result)).toThrow(error);
    });
  });

  describe('unwrapOr', () => {
    it('should return value for success result', () => {
      const result = Result.ok(42);
      expect(Result.unwrapOr(result, 0)).toBe(42);
    });

    it('should return default for failure result', () => {
      const result = Result.fail(new Error('error'));
      expect(Result.unwrapOr(result, 0)).toBe(0);
    });
  });

  describe('map', () => {
    it('should transform success value', () => {
      const result = Result.ok(5);
      const mapped = Result.map(result, (x) => x * 2);
      expect(Result.unwrap(mapped)).toBe(10);
    });

    it('should pass through failure', () => {
      const error = new Error('error');
      const result = Result.fail(error) as Result<number, Error>;
      const mapped = Result.map(result, (x: number) => x * 2);
      expect(Result.isFail(mapped)).toBe(true);
    });
  });

  describe('flatMap', () => {
    it('should chain successful operations', () => {
      const result = Result.ok(5);
      const chained = Result.flatMap(result, (x) => Result.ok(x * 2));
      expect(Result.unwrap(chained)).toBe(10);
    });

    it('should stop at first failure', () => {
      const result = Result.ok(5);
      const chained = Result.flatMap(result, () => Result.fail(new Error('chain error')));
      expect(Result.isFail(chained)).toBe(true);
    });

    it('should not execute function for failure', () => {
      let called = false;
      const result = Result.fail(new Error('error')) as Result<number, Error>;
      Result.flatMap(result, (x: number) => {
        called = true;
        return Result.ok(x);
      });
      expect(called).toBe(false);
    });
  });

  describe('mapError', () => {
    it('should transform error', () => {
      const result = Result.fail('original error');
      const mapped = Result.mapError(result, (e) => new Error(e));
      if (Result.isFail(mapped)) {
        expect(mapped.error.message).toBe('original error');
      }
    });

    it('should pass through success', () => {
      const result = Result.ok(42) as Result<number, string>;
      const mapped = Result.mapError(result, (e: string) => new Error(e));
      expect(Result.unwrap(mapped)).toBe(42);
    });
  });

  describe('combine', () => {
    it('should combine multiple success results', () => {
      const results = [Result.ok(1), Result.ok(2), Result.ok(3)];
      const combined = Result.combine(results);
      expect(Result.unwrap(combined)).toEqual([1, 2, 3]);
    });

    it('should return first failure', () => {
      const error = new Error('first error');
      const results = [Result.ok(1), Result.fail(error), Result.ok(3)];
      const combined = Result.combine(results);
      expect(Result.isFail(combined)).toBe(true);
      if (Result.isFail(combined)) {
        expect(combined.error).toBe(error);
      }
    });

    it('should handle empty array', () => {
      const combined = Result.combine([]);
      expect(Result.unwrap(combined)).toEqual([]);
    });
  });

  describe('try', () => {
    it('should capture successful execution', () => {
      const result = Result.try(() => 42);
      expect(Result.unwrap(result)).toBe(42);
    });

    it('should capture thrown error', () => {
      const result = Result.try(() => {
        throw new Error('thrown');
      });
      expect(Result.isFail(result)).toBe(true);
      if (Result.isFail(result)) {
        expect(result.error.message).toBe('thrown');
      }
    });

    it('should wrap non-Error throws', () => {
      const result = Result.try(() => {
        throw 'string error';
      });
      expect(Result.isFail(result)).toBe(true);
      if (Result.isFail(result)) {
        expect(result.error.message).toBe('string error');
      }
    });
  });

  describe('tryAsync', () => {
    it('should capture successful async execution', async () => {
      const result = await Result.tryAsync(async () => 42);
      expect(Result.unwrap(result)).toBe(42);
    });

    it('should capture rejected promise', async () => {
      const result = await Result.tryAsync(async () => {
        throw new Error('async error');
      });
      expect(Result.isFail(result)).toBe(true);
      if (Result.isFail(result)) {
        expect(result.error.message).toBe('async error');
      }
    });
  });
});
