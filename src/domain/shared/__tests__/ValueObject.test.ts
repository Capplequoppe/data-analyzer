import { describe, it, expect } from 'vitest';

import { ValueObject } from '../ValueObject';

interface TestProps {
  name: string;
  value: number;
}

class TestValueObject extends ValueObject<TestProps> {
  get name(): string {
    return this.props.name;
  }

  get value(): number {
    return this.props.value;
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.name, this.props.value];
  }
}

interface NestedProps {
  inner: TestValueObject;
  label: string;
}

class NestedValueObject extends ValueObject<NestedProps> {
  get inner(): TestValueObject {
    return this.props.inner;
  }

  get label(): string {
    return this.props.label;
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.inner, this.props.label];
  }
}

describe('ValueObject', () => {
  describe('immutability', () => {
    it('should freeze props', () => {
      const vo = new TestValueObject({ name: 'test', value: 42 });
      expect(Object.isFrozen(vo['props'])).toBe(true);
    });

    it('should not allow modification of props', () => {
      const vo = new TestValueObject({ name: 'test', value: 42 });
      expect(() => {
        // @ts-expect-error - Testing runtime immutability
        vo['props'].name = 'modified';
      }).toThrow();
    });
  });

  describe('equality', () => {
    it('should be equal when all components match', () => {
      const vo1 = new TestValueObject({ name: 'test', value: 42 });
      const vo2 = new TestValueObject({ name: 'test', value: 42 });
      expect(vo1.equals(vo2)).toBe(true);
    });

    it('should not be equal when name differs', () => {
      const vo1 = new TestValueObject({ name: 'test1', value: 42 });
      const vo2 = new TestValueObject({ name: 'test2', value: 42 });
      expect(vo1.equals(vo2)).toBe(false);
    });

    it('should not be equal when value differs', () => {
      const vo1 = new TestValueObject({ name: 'test', value: 42 });
      const vo2 = new TestValueObject({ name: 'test', value: 99 });
      expect(vo1.equals(vo2)).toBe(false);
    });

    it('should not be equal to null', () => {
      const vo = new TestValueObject({ name: 'test', value: 42 });
      expect(vo.equals(null)).toBe(false);
    });

    it('should not be equal to undefined', () => {
      const vo = new TestValueObject({ name: 'test', value: 42 });
      expect(vo.equals(undefined)).toBe(false);
    });

    it('should not be equal to different value object type', () => {
      class OtherValueObject extends ValueObject<TestProps> {
        protected getEqualityComponents(): unknown[] {
          return [this.props.name, this.props.value];
        }
      }

      const vo1 = new TestValueObject({ name: 'test', value: 42 });
      const vo2 = new OtherValueObject({ name: 'test', value: 42 });
      expect(vo1.equals(vo2)).toBe(false);
    });
  });

  describe('nested value objects', () => {
    it('should correctly compare nested value objects', () => {
      const inner1 = new TestValueObject({ name: 'inner', value: 10 });
      const inner2 = new TestValueObject({ name: 'inner', value: 10 });

      const nested1 = new NestedValueObject({ inner: inner1, label: 'test' });
      const nested2 = new NestedValueObject({ inner: inner2, label: 'test' });

      expect(nested1.equals(nested2)).toBe(true);
    });

    it('should detect differences in nested value objects', () => {
      const inner1 = new TestValueObject({ name: 'inner', value: 10 });
      const inner2 = new TestValueObject({ name: 'inner', value: 20 });

      const nested1 = new NestedValueObject({ inner: inner1, label: 'test' });
      const nested2 = new NestedValueObject({ inner: inner2, label: 'test' });

      expect(nested1.equals(nested2)).toBe(false);
    });
  });

  describe('toString', () => {
    it('should return a string representation', () => {
      const vo = new TestValueObject({ name: 'test', value: 42 });
      const str = vo.toString();
      expect(str).toContain('TestValueObject');
      expect(str).toContain('test');
      expect(str).toContain('42');
    });
  });
});
