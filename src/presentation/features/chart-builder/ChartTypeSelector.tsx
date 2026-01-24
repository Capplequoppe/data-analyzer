/**
 * ChartTypeSelector Component
 *
 * Visual grid for selecting chart types with icons and descriptions.
 */

import * as React from 'react';
import { useMemo } from 'react';

import {
  ChartType,
  CHART_TYPE_INFO,
  MVP_CHART_TYPES,
  POST_MVP_CHART_TYPES,
  getChartTypeInfo,
} from '@domain/visualization';

import { Badge, Tooltip, TooltipContent, TooltipTrigger } from '@presentation/components/ui';

export interface ChartTypeSelectorProps {
  selectedType: ChartType | null;
  onTypeSelect: (type: ChartType) => void;
  /** Columns available for recommendation */
  columnCount?: number;
  /** Suggest types based on data shape */
  recommendedTypes?: ChartType[];
  className?: string;
}

/**
 * ChartTypeSelector Component
 */
export function ChartTypeSelector({
  selectedType,
  onTypeSelect,
  columnCount: _columnCount = 0,
  recommendedTypes = [],
  className = '',
}: ChartTypeSelectorProps): React.ReactElement {
  // columnCount can be used in future for data-shape-based recommendations
  void _columnCount;
  // All available chart types (MVP + Post-MVP)
  const availableTypes = useMemo(() => [...MVP_CHART_TYPES, ...POST_MVP_CHART_TYPES], []);

  return (
    <div className={`space-y-4 ${className}`}>
      <h3 className="text-sm font-medium">Select Chart Type</h3>

      <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
        {availableTypes.map((type) => {
          const info = getChartTypeInfo(type);
          const isSelected = selectedType === type;
          const isRecommended = recommendedTypes.includes(type);

          return (
            <Tooltip key={type}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => onTypeSelect(type)}
                  className={`
                    relative flex flex-col items-center justify-center
                    rounded-lg border-2 p-3 transition-all
                    hover:border-primary hover:bg-accent
                    ${isSelected ? 'border-primary bg-primary/10' : 'border-border bg-background'}
                    ${isRecommended && !isSelected ? 'ring-2 ring-blue-500/50' : ''}
                  `}
                >
                  <span className="text-2xl">{info.icon}</span>
                  <span className="mt-1 text-xs font-medium">{info.label.split(' ')[0]}</span>
                  {isRecommended && (
                    <Badge
                      variant="secondary"
                      className="absolute -right-1 -top-1 h-4 w-4 p-0 text-xs"
                    >
                      ★
                    </Badge>
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-xs">
                <p className="font-medium">{info.label}</p>
                <p className="text-xs text-muted-foreground">{info.description}</p>
                {isRecommended && (
                  <p className="mt-1 text-xs text-blue-600">Recommended for your data</p>
                )}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>

      {selectedType && (
        <div className="rounded-md bg-muted p-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">{CHART_TYPE_INFO[selectedType].icon}</span>
            <div>
              <p className="text-sm font-medium">{CHART_TYPE_INFO[selectedType].label}</p>
              <p className="text-xs text-muted-foreground">
                {CHART_TYPE_INFO[selectedType].description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ChartTypeSelector;
