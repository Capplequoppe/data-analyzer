/**
 * Base ValueObject class for domain value objects.
 * Value objects are compared by their attributes, not by identity.
 * They are immutable by design.
 */
export abstract class ValueObject<T> {
  protected readonly props: T;

  constructor(props: T) {
    this.props = Object.freeze(props) as T;
  }

  /**
   * Two value objects are equal if all their properties are equal.
   */
  equals(other: ValueObject<T>): boolean {
    if (other === null || other === undefined) {
      return false;
    }
    if (!(other instanceof ValueObject)) {
      return false;
    }
    return JSON.stringify(this.props) === JSON.stringify(other.props);
  }
}
