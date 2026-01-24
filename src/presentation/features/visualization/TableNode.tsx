import { Handle, Position } from '@xyflow/react';
import { Key, Link2 } from 'lucide-react';
import { memo } from 'react';

import { Badge } from '@presentation/components/ui';

// ============================================================================
// Types
// ============================================================================

export interface TableNodeColumn {
  name: string;
  displayName: string;
  dataType: string;
  isPrimaryKey?: boolean;
  isForeignKey?: boolean;
}

export interface TableNodeData {
  tableId: string;
  tableName: string;
  displayName: string;
  columns: TableNodeColumn[];
  isSelected?: boolean;
  isHighlighted?: boolean;
  [key: string]: unknown; // Index signature for Record<string, unknown> compatibility
}

export interface TableNodeProps {
  data: TableNodeData;
}

// ============================================================================
// Helpers
// ============================================================================

function getTypeBadgeVariant(
  dataType: string
): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (dataType) {
    case 'INTEGER':
    case 'DECIMAL':
      return 'default';
    case 'TEXT':
      return 'secondary';
    case 'BOOLEAN':
      return 'outline';
    case 'DATE':
    case 'TIMESTAMP':
      return 'destructive';
    default:
      return 'secondary';
  }
}

function getTypeAbbreviation(dataType: string): string {
  switch (dataType) {
    case 'INTEGER':
      return 'INT';
    case 'DECIMAL':
      return 'DEC';
    case 'TEXT':
      return 'TXT';
    case 'BOOLEAN':
      return 'BOOL';
    case 'DATE':
      return 'DATE';
    case 'TIMESTAMP':
      return 'TS';
    default:
      return dataType.substring(0, 4).toUpperCase();
  }
}

// ============================================================================
// Component
// ============================================================================

function TableNodeComponent({ data }: TableNodeProps): React.ReactElement {
  const { displayName, columns, isSelected, isHighlighted } = data;

  return (
    <div
      className={`
        min-w-[180px] max-w-[250px] rounded-lg border bg-card shadow-sm
        transition-all duration-200
        ${isSelected ? 'ring-2 ring-primary border-primary' : 'border-border'}
        ${isHighlighted ? 'ring-2 ring-blue-400 border-blue-400' : ''}
      `}
    >
      {/* Header */}
      <div
        className={`
          px-3 py-2 border-b rounded-t-lg font-medium text-sm
          ${isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted'}
        `}
      >
        <span className="truncate block">{displayName}</span>
      </div>

      {/* Columns */}
      <div className="py-1">
        {columns.slice(0, 8).map((column) => (
          <div
            key={column.name}
            className="relative px-3 py-1 flex items-center gap-2 text-xs hover:bg-muted/50"
          >
            {/* Left handle for incoming connections */}
            <Handle
              type="target"
              position={Position.Left}
              id={`${column.name}-target`}
              className="!w-2 !h-2 !bg-muted-foreground/50 !border-none"
              style={{ top: 'auto', left: -4 }}
            />

            {/* Column indicator */}
            {column.isPrimaryKey && <Key className="h-3 w-3 text-amber-500 flex-shrink-0" />}
            {column.isForeignKey && !column.isPrimaryKey && (
              <Link2 className="h-3 w-3 text-blue-500 flex-shrink-0" />
            )}
            {!column.isPrimaryKey && !column.isForeignKey && <span className="w-3 flex-shrink-0" />}

            {/* Column name */}
            <span className="flex-1 truncate font-mono">{column.name}</span>

            {/* Column type */}
            <Badge
              variant={getTypeBadgeVariant(column.dataType)}
              className="text-[10px] px-1 py-0 h-4 flex-shrink-0"
            >
              {getTypeAbbreviation(column.dataType)}
            </Badge>

            {/* Right handle for outgoing connections */}
            <Handle
              type="source"
              position={Position.Right}
              id={`${column.name}-source`}
              className="!w-2 !h-2 !bg-muted-foreground/50 !border-none"
              style={{ top: 'auto', right: -4 }}
            />
          </div>
        ))}

        {/* Show more indicator */}
        {columns.length > 8 && (
          <div className="px-3 py-1 text-xs text-muted-foreground text-center">
            +{columns.length - 8} more columns
          </div>
        )}
      </div>
    </div>
  );
}

export const TableNode = memo(TableNodeComponent);
