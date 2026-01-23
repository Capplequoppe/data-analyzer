import { describe, it, expect } from 'vitest';

import {
  Guard,
  ArgumentNullError,
  ArgumentEmptyError,
  ArgumentOutOfRangeError,
  ArgumentFormatError,
} from '../Guard';

describe('Guard', () => {
  describe('againstNullOrUndefined', () => {
    it('should pass for defined value', () => {
      expect(() => Guard.againstNullOrUndefined('value', 'arg')).not.toThrow();
    });

    it('should pass for zero', () => {
      expect(() => Guard.againstNullOrUndefined(0, 'arg')).not.toThrow();
    });

    it('should pass for empty string', () => {
      expect(() => Guard.againstNullOrUndefined('', 'arg')).not.toThrow();
    });

    it('should throw for null', () => {
      expect(() => Guard.againstNullOrUndefined(null, 'myArg')).toThrow(ArgumentNullError);
      expect(() => Guard.againstNullOrUndefined(null, 'myArg')).toThrow("'myArg'");
    });

    it('should throw for undefined', () => {
      expect(() => Guard.againstNullOrUndefined(undefined, 'myArg')).toThrow(ArgumentNullError);
    });
  });

  describe('againstEmpty', () => {
    it('should pass for non-empty string', () => {
      expect(() => Guard.againstEmpty('hello', 'arg')).not.toThrow();
    });

    it('should throw for empty string', () => {
      expect(() => Guard.againstEmpty('', 'myArg')).toThrow(ArgumentEmptyError);
    });

    it('should throw for whitespace-only string', () => {
      expect(() => Guard.againstEmpty('   ', 'myArg')).toThrow(ArgumentEmptyError);
    });

    it('should throw for null', () => {
      expect(() => Guard.againstEmpty(null, 'myArg')).toThrow(ArgumentNullError);
    });
  });

  describe('againstTooShort', () => {
    it('should pass when length meets minimum', () => {
      expect(() => Guard.againstTooShort('hello', 5, 'arg')).not.toThrow();
    });

    it('should pass when length exceeds minimum', () => {
      expect(() => Guard.againstTooShort('hello world', 5, 'arg')).not.toThrow();
    });

    it('should throw when length is below minimum', () => {
      expect(() => Guard.againstTooShort('hi', 5, 'myArg')).toThrow(ArgumentOutOfRangeError);
    });
  });

  describe('againstTooLong', () => {
    it('should pass when length is within maximum', () => {
      expect(() => Guard.againstTooLong('hello', 10, 'arg')).not.toThrow();
    });

    it('should pass when length equals maximum', () => {
      expect(() => Guard.againstTooLong('hello', 5, 'arg')).not.toThrow();
    });

    it('should throw when length exceeds maximum', () => {
      expect(() => Guard.againstTooLong('hello world', 5, 'myArg')).toThrow(
        ArgumentOutOfRangeError
      );
    });
  });

  describe('againstOutOfRange', () => {
    it('should pass when length is within range', () => {
      expect(() => Guard.againstOutOfRange('hello', 3, 10, 'arg')).not.toThrow();
    });

    it('should throw when length is below minimum', () => {
      expect(() => Guard.againstOutOfRange('hi', 3, 10, 'myArg')).toThrow(ArgumentOutOfRangeError);
    });

    it('should throw when length exceeds maximum', () => {
      expect(() => Guard.againstOutOfRange('hello world', 3, 5, 'myArg')).toThrow(
        ArgumentOutOfRangeError
      );
    });
  });

  describe('againstNumberOutOfRange', () => {
    it('should pass when number is within range', () => {
      expect(() => Guard.againstNumberOutOfRange(5, 1, 10, 'arg')).not.toThrow();
    });

    it('should pass when number equals min', () => {
      expect(() => Guard.againstNumberOutOfRange(1, 1, 10, 'arg')).not.toThrow();
    });

    it('should pass when number equals max', () => {
      expect(() => Guard.againstNumberOutOfRange(10, 1, 10, 'arg')).not.toThrow();
    });

    it('should throw when number is below min', () => {
      expect(() => Guard.againstNumberOutOfRange(0, 1, 10, 'myArg')).toThrow(
        ArgumentOutOfRangeError
      );
    });

    it('should throw when number is above max', () => {
      expect(() => Guard.againstNumberOutOfRange(11, 1, 10, 'myArg')).toThrow(
        ArgumentOutOfRangeError
      );
    });
  });

  describe('againstNegative', () => {
    it('should pass for positive number', () => {
      expect(() => Guard.againstNegative(5, 'arg')).not.toThrow();
    });

    it('should pass for zero', () => {
      expect(() => Guard.againstNegative(0, 'arg')).not.toThrow();
    });

    it('should throw for negative number', () => {
      expect(() => Guard.againstNegative(-1, 'myArg')).toThrow(ArgumentOutOfRangeError);
    });
  });

  describe('againstInvalidFormat', () => {
    it('should pass for matching pattern', () => {
      expect(() =>
        Guard.againstInvalidFormat('hello', /^[a-z]+$/, 'arg', 'lowercase')
      ).not.toThrow();
    });

    it('should throw for non-matching pattern', () => {
      expect(() =>
        Guard.againstInvalidFormat('Hello123', /^[a-z]+$/, 'myArg', 'lowercase letters only')
      ).toThrow(ArgumentFormatError);
    });
  });

  describe('againstEmptyArray', () => {
    it('should pass for non-empty array', () => {
      expect(() => Guard.againstEmptyArray([1, 2, 3], 'arg')).not.toThrow();
    });

    it('should throw for empty array', () => {
      expect(() => Guard.againstEmptyArray([], 'myArg')).toThrow(ArgumentEmptyError);
    });
  });

  describe('againstDuplicates', () => {
    it('should pass for unique items', () => {
      const items = [{ id: 1 }, { id: 2 }, { id: 3 }];
      expect(() => Guard.againstDuplicates(items, (i) => i.id, 'arg')).not.toThrow();
    });

    it('should throw for duplicate items', () => {
      const items = [{ id: 1 }, { id: 2 }, { id: 1 }];
      expect(() => Guard.againstDuplicates(items, (i) => i.id, 'myArg')).toThrow('Duplicate');
    });
  });

  describe('combine', () => {
    it('should return valid when all results are valid', () => {
      const result = Guard.combine([{ valid: true }, { valid: true }, { valid: true }]);
      expect(result.valid).toBe(true);
      expect(result.messages).toHaveLength(0);
    });

    it('should collect all error messages', () => {
      const result = Guard.combine([
        { valid: false, message: 'Error 1' },
        { valid: true },
        { valid: false, message: 'Error 2' },
      ]);
      expect(result.valid).toBe(false);
      expect(result.messages).toEqual(['Error 1', 'Error 2']);
    });
  });
});

describe('Error Types', () => {
  describe('ArgumentNullError', () => {
    it('should have correct name', () => {
      const error = new ArgumentNullError('arg');
      expect(error.name).toBe('ArgumentNullError');
    });

    it('should include argument name in message', () => {
      const error = new ArgumentNullError('myArg');
      expect(error.message).toContain('myArg');
    });
  });

  describe('ArgumentEmptyError', () => {
    it('should have correct name', () => {
      const error = new ArgumentEmptyError('arg');
      expect(error.name).toBe('ArgumentEmptyError');
    });
  });

  describe('ArgumentOutOfRangeError', () => {
    it('should have correct name', () => {
      const error = new ArgumentOutOfRangeError('arg');
      expect(error.name).toBe('ArgumentOutOfRangeError');
    });

    it('should include range in message when provided', () => {
      const error = new ArgumentOutOfRangeError('arg', 1, 10);
      expect(error.message).toContain('1');
      expect(error.message).toContain('10');
    });
  });

  describe('ArgumentFormatError', () => {
    it('should have correct name', () => {
      const error = new ArgumentFormatError('arg', 'expected');
      expect(error.name).toBe('ArgumentFormatError');
    });

    it('should include expected format', () => {
      const error = new ArgumentFormatError('arg', 'email format');
      expect(error.message).toContain('email format');
    });
  });
});
