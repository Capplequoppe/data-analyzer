import { describe, it, expect } from 'vitest';

import { createTableId, ArgumentEmptyError } from '@domain/shared';

import { InvalidColumnNameError } from '../../errors';
import { RelationshipType } from '../../value-objects';
import {
  Relationship,
  SelfReferentialRelationshipError,
  InvalidRelationshipError,
} from '../Relationship';

describe('Relationship', () => {
  // Test fixtures
  const customersTableId = createTableId('550e8400-e29b-41d4-a716-446655440000');
  const ordersTableId = createTableId('550e8400-e29b-41d4-a716-446655440001');
  const productsTableId = createTableId('550e8400-e29b-41d4-a716-446655440002');

  describe('create', () => {
    it('should create a relationship with valid properties', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
        type: RelationshipType.MANY_TO_ONE,
      });

      expect(relationship.id).toBeDefined();
      expect(relationship.sourceTableId).toBe(ordersTableId);
      expect(relationship.sourceColumnName.value).toBe('customerId');
      expect(relationship.targetTableId).toBe(customersTableId);
      expect(relationship.targetColumnName.value).toBe('customerId');
      expect(relationship.type).toBe(RelationshipType.MANY_TO_ONE);
      expect(relationship.name).toBe(null);
      expect(relationship.createdAt).toBeInstanceOf(Date);
      expect(relationship.updatedAt).toBeInstanceOf(Date);
    });

    it('should generate a unique ID', () => {
      const rel1 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });
      const rel2 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'productId',
        targetTableId: productsTableId,
        targetColumnName: 'productId',
      });

      expect(rel1.id).not.toBe(rel2.id);
    });

    it('should default to ONE_TO_MANY type if not specified', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.type).toBe(RelationshipType.ONE_TO_MANY);
    });

    it('should allow setting an optional name', () => {
      const relationship = Relationship.create({
        name: 'customer_orders',
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.name).toBe('customer_orders');
    });
  });

  describe('invariants', () => {
    it('should reject self-referential relationship', () => {
      expect(() =>
        Relationship.create({
          sourceTableId: customersTableId,
          sourceColumnName: 'parentId',
          targetTableId: customersTableId,
          targetColumnName: 'customerId',
        })
      ).toThrow(SelfReferentialRelationshipError);
    });

    it('should reject empty source column name', () => {
      expect(() =>
        Relationship.create({
          sourceTableId: ordersTableId,
          sourceColumnName: '',
          targetTableId: customersTableId,
          targetColumnName: 'customerId',
        })
      ).toThrow(ArgumentEmptyError);
    });

    it('should reject empty target column name', () => {
      expect(() =>
        Relationship.create({
          sourceTableId: ordersTableId,
          sourceColumnName: 'customerId',
          targetTableId: customersTableId,
          targetColumnName: '',
        })
      ).toThrow(ArgumentEmptyError);
    });

    it('should reject invalid source column name format', () => {
      expect(() =>
        Relationship.create({
          sourceTableId: ordersTableId,
          sourceColumnName: '123invalid',
          targetTableId: customersTableId,
          targetColumnName: 'customerId',
        })
      ).toThrow(InvalidColumnNameError);
    });

    it('should reject invalid target column name format', () => {
      expect(() =>
        Relationship.create({
          sourceTableId: ordersTableId,
          sourceColumnName: 'customerId',
          targetTableId: customersTableId,
          targetColumnName: 'has spaces',
        })
      ).toThrow(InvalidColumnNameError);
    });
  });

  describe('describes', () => {
    it('should return true if table is the source', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.describes(ordersTableId)).toBe(true);
    });

    it('should return true if table is the target', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.describes(customersTableId)).toBe(true);
    });

    it('should return false if table is not involved', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.describes(productsTableId)).toBe(false);
    });
  });

  describe('getOtherTableId', () => {
    it('should return target when given source', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.getOtherTableId(ordersTableId)).toBe(customersTableId);
    });

    it('should return source when given target', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.getOtherTableId(customersTableId)).toBe(ordersTableId);
    });

    it('should throw when given unrelated table', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(() => relationship.getOtherTableId(productsTableId)).toThrow(InvalidRelationshipError);
    });
  });

  describe('isSource', () => {
    it('should return true for source table', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.isSource(ordersTableId)).toBe(true);
    });

    it('should return false for target table', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.isSource(customersTableId)).toBe(false);
    });
  });

  describe('isTarget', () => {
    it('should return true for target table', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.isTarget(customersTableId)).toBe(true);
    });

    it('should return false for source table', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.isTarget(ordersTableId)).toBe(false);
    });
  });

  describe('isEquivalentTo', () => {
    it('should be equivalent to identical relationship', () => {
      const rel1 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });
      const rel2 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(rel1.isEquivalentTo(rel2)).toBe(true);
    });

    it('should be equivalent to reverse relationship', () => {
      const rel1 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });
      const rel2 = Relationship.create({
        sourceTableId: customersTableId,
        sourceColumnName: 'customerId',
        targetTableId: ordersTableId,
        targetColumnName: 'customerId',
      });

      expect(rel1.isEquivalentTo(rel2)).toBe(true);
    });

    it('should not be equivalent with different columns', () => {
      const rel1 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });
      const rel2 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'alternateId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(rel1.isEquivalentTo(rel2)).toBe(false);
    });

    it('should not be equivalent with different tables', () => {
      const rel1 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });
      const rel2 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'productId',
        targetTableId: productsTableId,
        targetColumnName: 'productId',
      });

      expect(rel1.isEquivalentTo(rel2)).toBe(false);
    });

    it('should be case-insensitive for column names', () => {
      const rel1 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });
      const rel2 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'CUSTOMERID',
        targetTableId: customersTableId,
        targetColumnName: 'CUSTOMERID',
      });

      expect(rel1.isEquivalentTo(rel2)).toBe(true);
    });
  });

  describe('getDescription', () => {
    it('should return a human-readable description', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'id',
      });

      expect(relationship.getDescription()).toBe('customerId → id');
    });
  });

  describe('toJSON', () => {
    it('should serialize to plain object', () => {
      const relationship = Relationship.create({
        name: 'customer_orders',
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
        type: RelationshipType.MANY_TO_ONE,
      });

      const json = relationship.toJSON();

      expect(json.id).toBeDefined();
      expect(json.name).toBe('customer_orders');
      expect(json.sourceTableId).toBe(ordersTableId);
      expect(json.sourceColumnName).toBe('customerId');
      expect(json.targetTableId).toBe(customersTableId);
      expect(json.targetColumnName).toBe('customerId');
      expect(json.type).toBe(RelationshipType.MANY_TO_ONE);
      expect(json.createdAt).toBeDefined();
      expect(json.updatedAt).toBeDefined();
    });

    it('should serialize name as null when not provided', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      const json = relationship.toJSON();

      expect(json.name).toBe(null);
    });
  });

  describe('reconstitute', () => {
    it('should reconstitute from persistence', () => {
      const id = '660e8400-e29b-41d4-a716-446655440000';
      const createdAt = new Date('2024-01-01');
      const updatedAt = new Date('2024-06-01');

      const relationship = Relationship.reconstitute({
        id,
        name: 'customer_orders',
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
        type: RelationshipType.MANY_TO_ONE,
        createdAt,
        updatedAt,
      });

      expect(relationship.id).toBe(id);
      expect(relationship.name).toBe('customer_orders');
      expect(relationship.sourceTableId).toBe(ordersTableId);
      expect(relationship.targetTableId).toBe(customersTableId);
      expect(relationship.type).toBe(RelationshipType.MANY_TO_ONE);
      expect(relationship.createdAt).toEqual(createdAt);
      expect(relationship.updatedAt).toEqual(updatedAt);
    });

    it('should reconstitute with null name', () => {
      const relationship = Relationship.reconstitute({
        id: '660e8400-e29b-41d4-a716-446655440000',
        name: null,
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
        type: RelationshipType.ONE_TO_MANY,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      expect(relationship.name).toBe(null);
    });
  });

  describe('equality', () => {
    it('should be equal by ID', () => {
      const relationship = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });

      expect(relationship.equals(relationship)).toBe(true);
    });

    it('should not be equal to different relationship', () => {
      const rel1 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'customerId',
        targetTableId: customersTableId,
        targetColumnName: 'customerId',
      });
      const rel2 = Relationship.create({
        sourceTableId: ordersTableId,
        sourceColumnName: 'productId',
        targetTableId: productsTableId,
        targetColumnName: 'productId',
      });

      expect(rel1.equals(rel2)).toBe(false);
    });
  });
});
