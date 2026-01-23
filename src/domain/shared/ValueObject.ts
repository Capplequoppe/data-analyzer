/**
 * Base ValueObject class for domain value objects.
 * Value objects are compared by their attributes, not by identity.
 * They are immutable by design.
 */
export abstract class ValueObject<T extends object> {
  protected readonly props: Readonly<T>;

  constructor(props: T) {
    this.props = Object.freeze({ ...props }) as Readonly<T>;
  }

  /**
   * Returns the components used for equality comparison.
   * Subclasses should override this to specify which properties matter for equality.
   */
  protected abstract getEqualityComponents(): unknown[];

  /**
   * Two value objects are equal if all their equality components are equal.
   */
  equals(other: ValueObject<T> | null | undefined): boolean {
    if (other === null || other === undefined) {
      return false;
    }
    if (!(other instanceof ValueObject)) {
      return false;
    }
    if (other.constructor !== this.constructor) {
      return false;
    }

    const thisComponents = this.getEqualityComponents();
    const otherComponents = other.getEqualityComponents();

    if (thisComponents.length !== otherComponents.length) {
      return false;
    }

    return thisComponents.every((component, index) => {
      const otherComponent = otherComponents[index];
      // Handle nested value objects
      if (component instanceof ValueObject && otherComponent instanceof ValueObject) {
        return component.equals(otherComponent);
      }
      // Handle dates
      if (component instanceof Date && otherComponent instanceof Date) {
        return component.getTime() === otherComponent.getTime();
      }
      // Handle arrays
      if (Array.isArray(component) && Array.isArray(otherComponent)) {
        return JSON.stringify(component) === JSON.stringify(otherComponent);
      }
      return component === otherComponent;
    });
  }

  /**
   * Returns a string representation for debugging.
   */
  toString(): string {
    return `${this.constructor.name}(${JSON.stringify(this.props)})`;
  }
}
