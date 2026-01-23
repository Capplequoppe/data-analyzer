import { ValueObject } from './ValueObject';

// UUID v4 regex pattern
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface IdentifierProps {
  value: string;
}

/**
 * Generate a UUID v4
 */
function generateUuid(): string {
  // Use crypto.randomUUID if available (modern browsers)
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback implementation
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Validate that a string is a valid UUID v4
 */
function isValidUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

/**
 * Identifier value object for entity IDs.
 * Wraps a UUID string and provides validation.
 */
export class Identifier extends ValueObject<IdentifierProps> {
  private constructor(props: IdentifierProps) {
    super(props);
  }

  /**
   * Get the raw string value
   */
  get value(): string {
    return this.props.value;
  }

  /**
   * Create a new Identifier with a generated UUID
   */
  static create(): Identifier {
    return new Identifier({ value: generateUuid() });
  }

  /**
   * Create an Identifier from an existing UUID string
   * @throws Error if the value is not a valid UUID
   */
  static from(value: string): Identifier {
    if (!isValidUuid(value)) {
      throw new Error(`Invalid UUID format: ${value}`);
    }
    return new Identifier({ value });
  }

  /**
   * Check if a string is a valid UUID
   */
  static isValid(value: string): boolean {
    return isValidUuid(value);
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.value];
  }

  toString(): string {
    return this.props.value;
  }
}
