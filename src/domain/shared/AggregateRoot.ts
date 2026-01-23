import { Entity } from './Entity';

/**
 * Domain event interface for aggregate events.
 */
export interface DomainEvent {
  readonly occurredOn: Date;
  readonly aggregateId: unknown;
  readonly eventType: string;
}

/**
 * Base class for Aggregate Roots.
 * An Aggregate Root is an entity that acts as the entry point for a cluster of domain objects.
 * It enforces consistency boundaries and can emit domain events.
 */
export abstract class AggregateRoot<TId> extends Entity<TId> {
  private _domainEvents: DomainEvent[] = [];

  /**
   * Add a domain event to be dispatched after persistence.
   */
  protected addDomainEvent(event: DomainEvent): void {
    this._domainEvents.push(event);
  }

  /**
   * Get all pending domain events.
   */
  get domainEvents(): readonly DomainEvent[] {
    return [...this._domainEvents];
  }

  /**
   * Clear and return all domain events.
   * Should be called after events have been dispatched.
   */
  clearDomainEvents(): DomainEvent[] {
    const events = [...this._domainEvents];
    this._domainEvents = [];
    return events;
  }
}
