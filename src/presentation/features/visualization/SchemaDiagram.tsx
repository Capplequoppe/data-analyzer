import {
  ReactFlow,
  Background,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type NodeTypes,
  ConnectionLineType,
  useReactFlow,
  ReactFlowProvider,
  Panel,
} from '@xyflow/react';
import dagre from 'dagre';
import {
  ArrowUpRight,
  Download,
  FileCode,
  FileImage,
  Maximize,
  Minus,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import '@xyflow/react/dist/style.css';

import type { Table, Relationship } from '@domain/data-management/entities';
import { RelationshipType } from '@domain/data-management/value-objects';
import type { TableId } from '@domain/shared';

import {
  Button,
  Card,
  CardContent,
  Input,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@presentation/components/ui';

import { TableNode, type TableNodeData } from './TableNode';

// ============================================================================
// Types
// ============================================================================

export interface SchemaDiagramProps {
  tables: Table[];
  relationships: Relationship[];
  onTableClick?: (tableId: TableId) => void;
  onTableDoubleClick?: (tableId: TableId) => void;
  onConnectionRequest?: (params: ConnectionRequestParams) => void;
  className?: string;
}

export interface ConnectionRequestParams {
  sourceTableId: TableId;
  sourceColumnName: string;
  targetTableId: TableId;
  targetColumnName: string;
}

// Extend the data type to satisfy Record<string, unknown>
type TableNodeDataWithIndex = TableNodeData & Record<string, unknown>;

// ============================================================================
// Constants
// ============================================================================

const NODE_WIDTH = 200;
const NODE_HEIGHT = 180;

const nodeTypes: NodeTypes = {
  tableNode: TableNode as unknown as NodeTypes['tableNode'],
};

// ============================================================================
// Layout Functions
// ============================================================================

function getLayoutedElements(
  nodes: Node[],
  edges: Edge[],
  direction: 'TB' | 'LR' = 'LR'
): { nodes: Node[]; edges: Edge[] } {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({ rankdir: direction, nodesep: 80, ranksep: 100 });

  // Add nodes to dagre
  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  // Add edges to dagre
  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  // Run layout
  dagre.layout(dagreGraph);

  // Get new positions
  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - NODE_WIDTH / 2,
        y: nodeWithPosition.y - NODE_HEIGHT / 2,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
}

// ============================================================================
// Crow's Foot Notation Markers
// ============================================================================

/**
 * Custom SVG markers for crow's foot notation.
 * These are rendered in defs and referenced by edges.
 */
function CrowsFootMarkers(): React.ReactElement {
  return (
    <svg style={{ position: 'absolute', width: 0, height: 0 }}>
      <defs>
        {/* One marker (single line) */}
        <marker
          id="crowsfoot-one"
          viewBox="0 0 20 20"
          refX="15"
          refY="10"
          markerWidth="15"
          markerHeight="15"
          orient="auto-start-reverse"
        >
          <line x1="15" y1="5" x2="15" y2="15" stroke="currentColor" strokeWidth="2" />
        </marker>

        {/* Many marker (crow's foot - three lines) */}
        <marker
          id="crowsfoot-many"
          viewBox="0 0 20 20"
          refX="15"
          refY="10"
          markerWidth="15"
          markerHeight="15"
          orient="auto-start-reverse"
        >
          <line x1="5" y1="10" x2="15" y2="5" stroke="currentColor" strokeWidth="2" />
          <line x1="5" y1="10" x2="15" y2="10" stroke="currentColor" strokeWidth="2" />
          <line x1="5" y1="10" x2="15" y2="15" stroke="currentColor" strokeWidth="2" />
        </marker>

        {/* Zero-or-one marker (circle + line) */}
        <marker
          id="crowsfoot-zero-one"
          viewBox="0 0 30 20"
          refX="25"
          refY="10"
          markerWidth="20"
          markerHeight="15"
          orient="auto-start-reverse"
        >
          <circle cx="10" cy="10" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="18" y1="5" x2="18" y2="15" stroke="currentColor" strokeWidth="2" />
        </marker>

        {/* Zero-or-many marker (circle + crow's foot) */}
        <marker
          id="crowsfoot-zero-many"
          viewBox="0 0 30 20"
          refX="25"
          refY="10"
          markerWidth="20"
          markerHeight="15"
          orient="auto-start-reverse"
        >
          <circle cx="8" cy="10" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="15" y1="10" x2="25" y2="5" stroke="currentColor" strokeWidth="2" />
          <line x1="15" y1="10" x2="25" y2="10" stroke="currentColor" strokeWidth="2" />
          <line x1="15" y1="10" x2="25" y2="15" stroke="currentColor" strokeWidth="2" />
        </marker>
      </defs>
    </svg>
  );
}

// ============================================================================
// Edge Helpers
// ============================================================================

function getEdgeMarkers(type: RelationshipType): { start: string; end: string } {
  switch (type) {
    case RelationshipType.ONE_TO_MANY:
      return { start: 'url(#crowsfoot-one)', end: 'url(#crowsfoot-many)' };
    case RelationshipType.MANY_TO_ONE:
      return { start: 'url(#crowsfoot-many)', end: 'url(#crowsfoot-one)' };
    case RelationshipType.ONE_TO_ONE:
      return { start: 'url(#crowsfoot-one)', end: 'url(#crowsfoot-one)' };
    default:
      return { start: 'url(#crowsfoot-one)', end: 'url(#crowsfoot-many)' };
  }
}

function getEdgeStyle(type: RelationshipType): React.CSSProperties {
  switch (type) {
    case RelationshipType.ONE_TO_MANY:
      return { strokeWidth: 2, stroke: 'hsl(var(--muted-foreground))' };
    case RelationshipType.MANY_TO_ONE:
      return { strokeWidth: 2, stroke: 'hsl(var(--muted-foreground))' };
    case RelationshipType.ONE_TO_ONE:
      return { strokeWidth: 2, strokeDasharray: '3,3', stroke: 'hsl(var(--muted-foreground))' };
    default:
      return { strokeWidth: 2, stroke: 'hsl(var(--muted-foreground))' };
  }
}

function getRelationshipLabel(type: RelationshipType): string {
  switch (type) {
    case RelationshipType.ONE_TO_MANY:
      return '1:N';
    case RelationshipType.MANY_TO_ONE:
      return 'N:1';
    case RelationshipType.ONE_TO_ONE:
      return '1:1';
    default:
      return '';
  }
}

// ============================================================================
// Layout Persistence
// ============================================================================

const LAYOUT_STORAGE_KEY = 'schema-diagram-layout';

interface SavedLayout {
  positions: Record<string, { x: number; y: number }>;
  zoom?: number;
  timestamp: number;
}

function saveLayout(positions: Record<string, { x: number; y: number }>): void {
  const layout: SavedLayout = {
    positions,
    timestamp: Date.now(),
  };
  try {
    localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
  } catch (e) {
    console.warn('Failed to save layout:', e);
  }
}

function loadLayout(): SavedLayout | null {
  try {
    const stored = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as SavedLayout;
  } catch (e) {
    console.warn('Failed to load layout:', e);
    return null;
  }
}

// ============================================================================
// Inner Component (with ReactFlow hooks)
// ============================================================================

function SchemaDiagramInner({
  tables,
  relationships,
  onTableClick,
  onTableDoubleClick,
  onConnectionRequest,
}: SchemaDiagramProps): React.ReactElement {
  const navigate = useNavigate();
  const { fitView, zoomIn, zoomOut, setCenter } = useReactFlow();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [highlightedTableIds, setHighlightedTableIds] = useState<Set<string>>(new Set());
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  // Load saved positions
  const savedPositions = useMemo(() => {
    const layout = loadLayout();
    return layout?.positions || {};
  }, []);

  // Build nodes from tables
  const initialNodes = useMemo((): Node[] => {
    return tables.map((table, index) => {
      // Get foreign key columns
      const foreignKeyColumns = new Set(
        relationships
          .filter((r) => r.sourceTableId === table.id)
          .map((r) => r.sourceColumnName.value)
      );

      // Get primary key columns (from incoming relationships)
      const primaryKeyColumns = new Set(
        relationships
          .filter((r) => r.targetTableId === table.id)
          .map((r) => r.targetColumnName.value)
      );

      const nodeData: TableNodeDataWithIndex = {
        tableId: table.id,
        tableName: table.name.value,
        displayName: table.name.displayName,
        columns: table.columns.map((col) => ({
          name: col.name.value,
          displayName: col.displayName,
          dataType: col.dataType,
          isPrimaryKey: primaryKeyColumns.has(col.name.value),
          isForeignKey: foreignKeyColumns.has(col.name.value),
        })),
        isSelected: false,
        isHighlighted: false,
      };

      // Use saved position if available, otherwise use grid position
      const savedPos = savedPositions[table.id];
      const position = savedPos || { x: (index % 4) * 250, y: Math.floor(index / 4) * 220 };

      return {
        id: table.id,
        type: 'tableNode',
        position,
        data: nodeData,
      };
    });
  }, [tables, relationships, savedPositions]);

  // Build edges from relationships
  const initialEdges = useMemo((): Edge[] => {
    return relationships.map((rel) => {
      const markers = getEdgeMarkers(rel.type);
      return {
        id: rel.id,
        source: rel.sourceTableId,
        target: rel.targetTableId,
        sourceHandle: `${rel.sourceColumnName.value}-source`,
        targetHandle: `${rel.targetColumnName.value}-target`,
        type: ConnectionLineType.SmoothStep,
        animated: false,
        markerStart: markers.start,
        markerEnd: markers.end,
        style: getEdgeStyle(rel.type),
        label: getRelationshipLabel(rel.type),
        labelStyle: {
          fontSize: 10,
          fontWeight: 600,
          fill: 'hsl(var(--muted-foreground))',
        },
        labelBgStyle: {
          fill: 'hsl(var(--background))',
          fillOpacity: 0.8,
        },
        labelBgPadding: [4, 2] as [number, number],
        labelBgBorderRadius: 4,
        data: {
          relationshipType: rel.type,
          sourceColumn: rel.sourceColumnName.value,
          targetColumn: rel.targetColumnName.value,
        },
      };
    });
  }, [relationships]);

  // Apply dagre layout
  const { nodes: layoutedNodes, edges: layoutedEdges } = useMemo(() => {
    if (initialNodes.length === 0) return { nodes: [], edges: [] };
    return getLayoutedElements(initialNodes, initialEdges);
  }, [initialNodes, initialEdges]);

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState(layoutedNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutedEdges);

  // Update nodes when selection/highlight changes
  useEffect(() => {
    setNodes((nds) =>
      nds.map((node) => ({
        ...node,
        data: {
          ...node.data,
          isSelected: node.id === selectedTableId,
          isHighlighted: highlightedTableIds.has(node.id),
        },
      }))
    );
  }, [selectedTableId, highlightedTableIds, setNodes]);

  // Handle search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setHighlightedTableIds(new Set());
      return;
    }

    const query = searchQuery.toLowerCase();
    const matchingIds = new Set<string>(
      tables
        .filter(
          (t) =>
            t.name.value.toLowerCase().includes(query) ||
            t.name.displayName.toLowerCase().includes(query)
        )
        .map((t) => t.id as string)
    );

    setHighlightedTableIds(matchingIds);

    // Auto-zoom to first match
    if (matchingIds.size === 1) {
      const matchingNode = nodes.find((n) => matchingIds.has(n.id));
      if (matchingNode) {
        setCenter(
          matchingNode.position.x + NODE_WIDTH / 2,
          matchingNode.position.y + NODE_HEIGHT / 2,
          {
            zoom: 1,
            duration: 500,
          }
        );
      }
    }
  }, [searchQuery, tables, nodes, setCenter]);

  // Handlers
  const handleNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      setSelectedTableId(node.id);
      onTableClick?.(node.id as TableId);
    },
    [onTableClick]
  );

  const handleNodeDoubleClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      if (onTableDoubleClick) {
        onTableDoubleClick(node.id as TableId);
      } else {
        navigate(`/tables/${node.id}`);
      }
    },
    [navigate, onTableDoubleClick]
  );

  const handlePaneClick = useCallback(() => {
    setSelectedTableId(null);
    setHoveredEdgeId(null);
  }, []);

  // Save layout when nodes are moved
  const handleNodeDragStop = useCallback(
    (_event: React.MouseEvent, _node: Node, allNodes: Node[]) => {
      const positions: Record<string, { x: number; y: number }> = {};
      allNodes.forEach((n) => {
        positions[n.id] = n.position;
      });
      saveLayout(positions);
    },
    []
  );

  // Handle edge hover for relationship highlighting
  const handleEdgeMouseEnter = useCallback((_event: React.MouseEvent, edge: Edge) => {
    setHoveredEdgeId(edge.id);
    // Highlight the connected tables
    setHighlightedTableIds(new Set([edge.source, edge.target]));
  }, []);

  const handleEdgeMouseLeave = useCallback(() => {
    setHoveredEdgeId(null);
    if (!searchQuery.trim()) {
      setHighlightedTableIds(new Set());
    }
  }, [searchQuery]);

  // Handle new connection creation
  const handleConnect = useCallback(
    (params: {
      source: string | null;
      target: string | null;
      sourceHandle: string | null;
      targetHandle: string | null;
    }) => {
      if (!params.source || !params.target || !params.sourceHandle || !params.targetHandle) return;

      // Extract column names from handles (format: "columnName-source" or "columnName-target")
      const sourceColumnName = params.sourceHandle.replace('-source', '');
      const targetColumnName = params.targetHandle.replace('-target', '');

      // Call the callback if provided
      if (onConnectionRequest) {
        onConnectionRequest({
          sourceTableId: params.source as TableId,
          sourceColumnName,
          targetTableId: params.target as TableId,
          targetColumnName,
        });
      }
    },
    [onConnectionRequest]
  );

  const handleResetLayout = useCallback(() => {
    const { nodes: newNodes, edges: newEdges } = getLayoutedElements(initialNodes, initialEdges);
    setNodes(newNodes);
    setEdges(newEdges);
    setTimeout(() => fitView({ duration: 500, padding: 0.2 }), 100);
  }, [initialNodes, initialEdges, setNodes, setEdges, fitView]);

  const handleFitView = useCallback(() => {
    fitView({ duration: 500, padding: 0.2 });
  }, [fitView]);

  const handleExportPNG = useCallback(async () => {
    // Find the ReactFlow viewport element
    const viewport = document.querySelector('.react-flow__viewport');
    if (!viewport) return;

    try {
      // Dynamic import of html2canvas
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(viewport as HTMLElement, {
        backgroundColor: '#ffffff',
        scale: 2,
      });

      const link = document.createElement('a');
      link.download = 'schema-diagram.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Failed to export diagram:', err);
    }
  }, []);

  const handleExportSVG = useCallback(() => {
    // Get the ReactFlow SVG elements
    const svgElement = document.querySelector('.react-flow__viewport');
    if (!svgElement) return;

    // Create a standalone SVG
    const nodes = document.querySelectorAll('.react-flow__node');
    const edges = document.querySelectorAll('.react-flow__edge');

    // Get viewport bounds
    const viewportRect = svgElement.getBoundingClientRect();
    const width = viewportRect.width;
    const height = viewportRect.height;

    // Build SVG content manually
    let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;
    svgContent += '<style>';
    svgContent += '.table-node { fill: white; stroke: #e5e7eb; stroke-width: 1; }';
    svgContent += '.table-header { fill: #f3f4f6; }';
    svgContent += '.table-name { font-family: sans-serif; font-size: 14px; font-weight: 600; }';
    svgContent += '.column-text { font-family: monospace; font-size: 12px; }';
    svgContent += '.edge { stroke: #9ca3af; stroke-width: 2; fill: none; }';
    svgContent += '</style>';

    // Add edges (simplified representation)
    edges.forEach((edge) => {
      const path = edge.querySelector('path');
      if (path) {
        const d = path.getAttribute('d');
        if (d) {
          svgContent += `<path class="edge" d="${d}" />`;
        }
      }
    });

    // Add simplified node representations
    nodes.forEach((node) => {
      const transform = node.getAttribute('style');
      const match = transform?.match(/translate\(([^,]+)px,\s*([^)]+)px\)/);
      if (match) {
        const x = parseFloat(match[1]);
        const y = parseFloat(match[2]);
        const nodeRect = node.getBoundingClientRect();

        svgContent += `<g transform="translate(${x}, ${y})">`;
        svgContent += `<rect class="table-node" x="0" y="0" width="${nodeRect.width}" height="${nodeRect.height}" rx="8" />`;
        svgContent += `<rect class="table-header" x="0" y="0" width="${nodeRect.width}" height="40" rx="8" />`;

        // Try to get table name
        const titleEl = node.querySelector('.font-semibold');
        if (titleEl?.textContent) {
          svgContent += `<text class="table-name" x="10" y="25">${titleEl.textContent}</text>`;
        }

        svgContent += '</g>';
      }
    });

    svgContent += '</svg>';

    // Create download link
    const blob = new Blob([svgContent], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = 'schema-diagram.svg';
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      // Skip if focus is in an input
      if (document.activeElement?.tagName === 'INPUT') {
        if (e.key === 'Escape') {
          setSearchQuery('');
          (document.activeElement as HTMLElement).blur();
        }
        return;
      }

      // Focus search on Ctrl+F
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }

      // Escape to clear selection
      if (e.key === 'Escape') {
        setSelectedTableId(null);
        setSearchQuery('');
        searchInputRef.current?.blur();
      }

      // Enter to navigate to selected table
      if (e.key === 'Enter' && selectedTableId) {
        navigate(`/tables/${selectedTableId}`);
      }

      // Tab navigation between tables
      if (e.key === 'Tab' && tables.length > 0) {
        e.preventDefault();
        const tableIds = tables.map((t) => t.id as string);
        const currentIndex = selectedTableId ? tableIds.indexOf(selectedTableId) : -1;
        const nextIndex = e.shiftKey
          ? (currentIndex - 1 + tableIds.length) % tableIds.length
          : (currentIndex + 1) % tableIds.length;
        const nextId = tableIds[nextIndex];
        setSelectedTableId(nextId);

        // Center on the selected node
        const selectedNode = nodes.find((n) => n.id === nextId);
        if (selectedNode) {
          setCenter(
            selectedNode.position.x + NODE_WIDTH / 2,
            selectedNode.position.y + NODE_HEIGHT / 2,
            { zoom: 1, duration: 300 }
          );
        }
      }

      // Arrow key navigation (relative positioning)
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && selectedTableId) {
        e.preventDefault();
        const currentNode = nodes.find((n) => n.id === selectedTableId);
        if (!currentNode) return;

        // Find the closest node in the direction
        let closestNode: Node | undefined = undefined;
        let closestDistance = Infinity;

        nodes.forEach((node) => {
          if (node.id === selectedTableId) return;

          const dx = node.position.x - currentNode.position.x;
          const dy = node.position.y - currentNode.position.y;

          let isInDirection = false;
          switch (e.key) {
            case 'ArrowUp':
              isInDirection = dy < -50 && Math.abs(dx) < Math.abs(dy);
              break;
            case 'ArrowDown':
              isInDirection = dy > 50 && Math.abs(dx) < Math.abs(dy);
              break;
            case 'ArrowLeft':
              isInDirection = dx < -50 && Math.abs(dy) < Math.abs(dx);
              break;
            case 'ArrowRight':
              isInDirection = dx > 50 && Math.abs(dy) < Math.abs(dx);
              break;
          }

          if (isInDirection) {
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < closestDistance) {
              closestDistance = distance;
              closestNode = node;
            }
          }
        });

        if (closestNode !== undefined) {
          const targetNode = closestNode as Node;
          setSelectedTableId(targetNode.id);
          setCenter(
            targetNode.position.x + NODE_WIDTH / 2,
            targetNode.position.y + NODE_HEIGHT / 2,
            { zoom: 1, duration: 300 }
          );
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedTableId, navigate, tables, nodes, setCenter]);

  // Empty state
  if (tables.length === 0) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="text-center py-12">
          <FileImage className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No Tables Yet</h3>
          <p className="text-muted-foreground text-sm mb-4">
            Import data to see your schema diagram
          </p>
          <Button variant="outline" onClick={() => navigate('/tables')}>
            Go to Tables
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="h-full w-full relative">
      {/* Custom crow's foot markers */}
      <CrowsFootMarkers />

      <ReactFlow
        nodes={nodes}
        edges={edges.map((edge) => ({
          ...edge,
          style: {
            ...edge.style,
            stroke: hoveredEdgeId === edge.id ? 'hsl(var(--primary))' : edge.style?.stroke,
            strokeWidth: hoveredEdgeId === edge.id ? 3 : 2,
          },
          animated: hoveredEdgeId === edge.id,
        }))}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        onNodeDoubleClick={handleNodeDoubleClick}
        onNodeDragStop={handleNodeDragStop}
        onPaneClick={handlePaneClick}
        onEdgeMouseEnter={handleEdgeMouseEnter}
        onEdgeMouseLeave={handleEdgeMouseLeave}
        onConnect={handleConnect}
        nodeTypes={nodeTypes}
        connectionLineType={ConnectionLineType.SmoothStep}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        {/* Search Panel */}
        <Panel position="top-left" className="m-2">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                ref={searchInputRef}
                placeholder="Search tables... (Ctrl+F)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 w-64 bg-background"
              />
            </div>
            {highlightedTableIds.size > 0 && (
              <span className="text-sm text-muted-foreground">
                {highlightedTableIds.size} match{highlightedTableIds.size !== 1 ? 'es' : ''}
              </span>
            )}
          </div>
        </Panel>

        {/* Controls Panel */}
        <Panel position="top-right" className="m-2">
          <div className="flex items-center gap-1 bg-background border rounded-md p-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleFitView}>
                  <Maximize className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Fit to view</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => zoomIn()}>
                  <Plus className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Zoom in</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => zoomOut()}>
                  <Minus className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Zoom out</TooltipContent>
            </Tooltip>

            <div className="w-px h-6 bg-border" />

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleResetLayout}>
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Reset layout</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleExportPNG}>
                  <Download className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Export as PNG</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleExportSVG}>
                  <FileCode className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Export as SVG</TooltipContent>
            </Tooltip>
          </div>
        </Panel>

        {/* Selected Table Info Panel */}
        {selectedTableId && (
          <Panel position="bottom-left" className="m-2">
            <Card className="w-64">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">
                      {tables.find((t) => t.id === selectedTableId)?.name.displayName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {tables.find((t) => t.id === selectedTableId)?.columnCount} columns
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/tables/${selectedTableId}`)}
                  >
                    <ArrowUpRight className="h-4 w-4 mr-1" />
                    Open
                  </Button>
                </div>
              </CardContent>
            </Card>
          </Panel>
        )}

        {/* Background */}
        <Background gap={16} size={1} />

        {/* Minimap for large schemas */}
        {tables.length > 6 && (
          <MiniMap
            nodeColor={(node) => {
              if (node.id === selectedTableId) return 'hsl(var(--primary))';
              if (highlightedTableIds.has(node.id)) return 'hsl(210 100% 50%)';
              return 'hsl(var(--muted))';
            }}
            maskColor="rgba(0, 0, 0, 0.1)"
            className="!bottom-2 !right-2"
          />
        )}
      </ReactFlow>
    </div>
  );
}

// ============================================================================
// Main Component (with Provider)
// ============================================================================

export function SchemaDiagram(props: SchemaDiagramProps): React.ReactElement {
  const { className = '' } = props;

  return (
    <div className={`h-[600px] w-full border rounded-lg overflow-hidden ${className}`}>
      <ReactFlowProvider>
        <SchemaDiagramInner {...props} />
      </ReactFlowProvider>
    </div>
  );
}
