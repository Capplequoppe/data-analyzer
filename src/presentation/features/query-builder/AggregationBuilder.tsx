import { BarChart3, Plus } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/presentation/components/ui';

import { Aggregation, AggregateFunction } from '@domain/query';

import { AggregationRow } from './AggregationRow';
import { ColumnWithTable } from './ColumnSelector';

export interface AggregationBuilderProps {
  aggregations: Aggregation[];
  columns: ColumnWithTable[];
  onAddAggregation: (aggregation: Aggregation) => void;
  onUpdateAggregation: (aggregationId: string, aggregation: Aggregation) => void;
  onRemoveAggregation: (aggregationId: string) => void;
}

/**
 * AggregationBuilder Component
 *
 * Allows users to add and configure aggregations (metrics) for their query.
 */
export function AggregationBuilder({
  aggregations,
  columns,
  onAddAggregation,
  onUpdateAggregation,
  onRemoveAggregation,
}: AggregationBuilderProps): React.ReactElement {
  const handleAddAggregation = () => {
    // Default to COUNT(*) when adding new aggregation
    const newAgg = Aggregation.create({
      function: AggregateFunction.COUNT,
      column: null,
    });
    onAddAggregation(newAgg);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">Metrics (Aggregations)</h4>
        <Button variant="ghost" size="sm" onClick={handleAddAggregation} className="h-8">
          <Plus className="mr-1 h-4 w-4" />
          Add Metric
        </Button>
      </div>

      {aggregations.length === 0 ? (
        <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          <div className="flex flex-col items-center gap-2">
            <BarChart3 className="h-8 w-8 opacity-50" />
            <span>No aggregations. All rows will be returned.</span>
            <Button variant="outline" size="sm" onClick={handleAddAggregation}>
              <Plus className="mr-1 h-4 w-4" />
              Add Metric
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {aggregations.map((agg) => (
            <AggregationRow
              key={agg.id}
              aggregation={agg}
              columns={columns}
              onUpdateAggregation={(updated) => onUpdateAggregation(agg.id, updated)}
              onRemoveAggregation={() => onRemoveAggregation(agg.id)}
            />
          ))}
        </div>
      )}

      {aggregations.length > 0 && (
        <div className="text-xs text-muted-foreground">
          {aggregations.length} metric{aggregations.length !== 1 ? 's' : ''} configured
        </div>
      )}
    </div>
  );
}
