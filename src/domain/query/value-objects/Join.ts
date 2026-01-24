import { RelationshipId } from '@domain/shared/branded-types';
import { ValueObject } from '@domain/shared/ValueObject';

import { JoinType } from './JoinType';
import { TableReference } from './TableReference';

/**
 * Properties for Join value object
 */
interface JoinProps {
  relationshipId: RelationshipId;
  joinType: JoinType;
  targetTable: TableReference;
}

/**
 * Join value object
 *
 * Represents a table join in the query.
 * Uses an existing relationship to determine the join condition.
 */
export class Join extends ValueObject<JoinProps> {
  private constructor(props: JoinProps) {
    super(props);
  }

  get relationshipId(): RelationshipId {
    return this.props.relationshipId;
  }

  get joinType(): JoinType {
    return this.props.joinType;
  }

  get targetTable(): TableReference {
    return this.props.targetTable;
  }

  /**
   * Create a new Join
   */
  static create(
    relationshipId: RelationshipId,
    targetTable: TableReference,
    joinType: JoinType = JoinType.LEFT
  ): Join {
    return new Join({
      relationshipId,
      joinType,
      targetTable,
    });
  }

  /**
   * Create an INNER JOIN
   */
  static inner(relationshipId: RelationshipId, targetTable: TableReference): Join {
    return new Join({
      relationshipId,
      joinType: JoinType.INNER,
      targetTable,
    });
  }

  /**
   * Create a LEFT JOIN
   */
  static left(relationshipId: RelationshipId, targetTable: TableReference): Join {
    return new Join({
      relationshipId,
      joinType: JoinType.LEFT,
      targetTable,
    });
  }

  /**
   * Create a RIGHT JOIN
   */
  static right(relationshipId: RelationshipId, targetTable: TableReference): Join {
    return new Join({
      relationshipId,
      joinType: JoinType.RIGHT,
      targetTable,
    });
  }

  /**
   * Create a Join with a different join type
   */
  withJoinType(joinType: JoinType): Join {
    return new Join({
      ...this.props,
      joinType,
    });
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.relationshipId, this.props.joinType, this.props.targetTable];
  }

  /**
   * Serialize to plain object
   */
  toJSON(): {
    relationshipId: string;
    joinType: JoinType;
    targetTable: ReturnType<TableReference['toJSON']>;
  } {
    return {
      relationshipId: this.props.relationshipId,
      joinType: this.props.joinType,
      targetTable: this.props.targetTable.toJSON(),
    };
  }
}
