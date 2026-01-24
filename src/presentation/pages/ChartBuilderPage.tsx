/**
 * ChartBuilderPage Component
 *
 * Main page for creating and editing charts.
 * Integrates query selection, chart type selection, data mapping,
 * configuration, and live preview.
 */

import {
  ArrowLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Maximize2,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import * as React from 'react';
import { useState, useCallback, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';

import { DataType } from '@domain/data-management/value-objects';
import { createQueryId } from '@domain/shared';
import {
  Chart,
  ChartType,
  ChartOptions,
  DataMapping,
  CHART_TYPE_INFO,
} from '@domain/visualization';

import { QueryExecutionService, QueryResult } from '@application/services';

import {
  getDuckDBService,
  DuckDBTableRepository,
  getDuckDBRelationshipRepository,
  getDuckDBChartRepository,
} from '@infrastructure/persistence';
import { DuckDBSqlGenerator } from '@infrastructure/query';

import { ChartRenderer } from '@presentation/components/charts';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  ScrollArea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@presentation/components/ui';
import {
  ChartTypeSelector,
  ChartConfigPanel,
  DataMappingPanel,
  type QueryColumn,
  type SampleData,
} from '@presentation/features/chart-builder';
import { useTheme } from '@presentation/hooks';
import { useSavedQueriesStore, useChartsStore, useChartById } from '@presentation/stores';

/**
 * Convert QueryResult columns to QueryColumn format for DataMappingPanel
 */
function toQueryColumns(result: QueryResult | null): QueryColumn[] {
  if (!result) return [];

  return result.columns.map((col) => ({
    name: col.name,
    dataType: col.dataType,
    isAggregation: col.isAggregation,
  }));
}

/**
 * Recommend chart types based on data shape
 */
function recommendChartTypes(columns: QueryColumn[], rowCount: number): ChartType[] {
  const recommendations: ChartType[] = [];

  const numericColumns = columns.filter(
    (c) => c.dataType === DataType.INTEGER || c.dataType === DataType.DECIMAL
  );
  const categoricalColumns = columns.filter((c) => c.dataType === DataType.TEXT);
  const dateColumns = columns.filter(
    (c) => c.dataType === DataType.DATE || c.dataType === DataType.TIMESTAMP
  );

  const hasNumeric = numericColumns.length > 0;
  const hasCategorical = categoricalColumns.length > 0;
  const hasDate = dateColumns.length > 0;
  const hasMultipleNumeric = numericColumns.length >= 2;
  const isSmallDataset = rowCount <= 10;

  // Time series data - recommend line and area charts
  if (hasDate && hasNumeric) {
    recommendations.push(ChartType.LINE);
    recommendations.push(ChartType.AREA);
  }

  // Categorical comparisons - recommend bar charts
  if (hasCategorical && hasNumeric) {
    recommendations.push(ChartType.BAR);
    recommendations.push(ChartType.HORIZONTAL_BAR);
  }

  // Small datasets with parts of whole - recommend pie/donut
  if (isSmallDataset && hasCategorical && hasNumeric) {
    recommendations.push(ChartType.PIE);
    recommendations.push(ChartType.DONUT);
  }

  // Two numeric columns - recommend scatter
  if (hasMultipleNumeric) {
    recommendations.push(ChartType.SCATTER);
  }

  // Default recommendations if no specific match
  if (recommendations.length === 0 && hasNumeric) {
    recommendations.push(ChartType.BAR);
    recommendations.push(ChartType.LINE);
  }

  // Remove duplicates and limit to top 3
  return [...new Set(recommendations)].slice(0, 3);
}

/**
 * ChartBuilderPage Component
 */
export function ChartBuilderPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id;

  // Stores
  const queries = useSavedQueriesStore((state) => state.queries);
  const loadQueries = useSavedQueriesStore((state) => state.loadQueries);
  const { saveChart: saveChartToStore, loadCharts } = useChartsStore();
  const existingChart = useChartById(id);
  const { resolvedTheme } = useTheme();

  // Loading state
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isExecutingQuery, setIsExecutingQuery] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chart state
  const [chartName, setChartName] = useState('');
  const [chartDescription, setChartDescription] = useState('');
  const [selectedQueryId, setSelectedQueryId] = useState<string | null>(null);
  const [chartType, setChartType] = useState<ChartType | null>(null);
  const [dataMapping, setDataMapping] = useState<DataMapping>(DataMapping.empty());
  const [chartOptions, setChartOptions] = useState<ChartOptions | null>(null);

  // Query execution
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);

  // UI state
  const [showPreview, setShowPreview] = useState(true);
  const [showConfigPanel, setShowConfigPanel] = useState(true);
  const [activeConfigTab, setActiveConfigTab] = useState<'mapping' | 'style'>('mapping');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Load initial data
  useEffect(() => {
    const loadData = async (): Promise<void> => {
      setIsLoading(true);
      try {
        await Promise.all([loadQueries(), loadCharts()]);
      } catch (err) {
        console.error('Failed to load data:', err);
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [loadQueries, loadCharts]);

  // Load existing chart if editing
  useEffect(() => {
    if (existingChart && !isNew) {
      setChartName(existingChart.name);
      setChartDescription(existingChart.description ?? '');
      setSelectedQueryId(existingChart.queryId as string);
      setChartType(existingChart.type);
      setDataMapping(existingChart.mapping);
      setChartOptions(existingChart.options);
    }
  }, [existingChart, isNew]);

  // Execute query when selected
  useEffect(() => {
    const executeSelectedQuery = async (): Promise<void> => {
      if (!selectedQueryId) {
        setQueryResult(null);
        return;
      }

      const query = queries.find((q) => q.id === selectedQueryId);
      if (!query) {
        setQueryResult(null);
        return;
      }

      setIsExecutingQuery(true);
      setError(null);

      try {
        const db = getDuckDBService();
        const tableRepo = new DuckDBTableRepository(db);
        const relationshipRepo = getDuckDBRelationshipRepository(db);
        const relationships = await relationshipRepo.findAll();
        const sqlGenerator = new DuckDBSqlGenerator(relationships);
        const executionService = new QueryExecutionService(
          db,
          sqlGenerator,
          tableRepo,
          relationships
        );

        const result = await executionService.preview(query, 1000);
        setQueryResult(result);
      } catch (err) {
        console.error('Failed to execute query:', err);
        setError(err instanceof Error ? err.message : 'Failed to execute query');
        setQueryResult(null);
      } finally {
        setIsExecutingQuery(false);
      }
    };

    executeSelectedQuery();
  }, [selectedQueryId, queries]);

  // Update chart options when chart type changes
  useEffect(() => {
    if (chartType && !chartOptions) {
      setChartOptions(ChartOptions.defaultFor(chartType));
    } else if (
      chartType &&
      chartOptions &&
      chartOptions.typeSpecific.type !== getTypeSpecificType(chartType)
    ) {
      // Reset to defaults for new chart type
      setChartOptions(ChartOptions.defaultFor(chartType));
    }
  }, [chartType, chartOptions]);

  // Get columns from query result
  const queryColumns = useMemo(() => toQueryColumns(queryResult), [queryResult]);

  // Get sample data for preview (first 5 rows)
  const sampleData = useMemo((): SampleData | undefined => {
    if (!queryResult || queryResult.rows.length === 0) return undefined;
    return {
      columns: queryResult.columns.map((c) => c.name),
      rows: queryResult.rows.slice(0, 5),
    };
  }, [queryResult]);

  // Get recommended chart types based on data shape
  const recommendedChartTypes = useMemo(
    () => recommendChartTypes(queryColumns, queryResult?.rowCount ?? 0),
    [queryColumns, queryResult?.rowCount]
  );

  // Build chart object for preview
  const previewChart = useMemo((): Chart | null => {
    if (!chartType || !selectedQueryId) return null;

    try {
      const chart = Chart.create({
        name: chartName || 'Preview',
        queryId: createQueryId(selectedQueryId),
        type: chartType,
        mapping: dataMapping,
        options: chartOptions ?? ChartOptions.defaultFor(chartType),
      });
      return chart;
    } catch {
      return null;
    }
  }, [chartType, selectedQueryId, dataMapping, chartOptions, chartName]);

  // Build query result data for chart renderer
  const chartData = useMemo(() => {
    if (!queryResult) {
      return { columns: [], rows: [] };
    }
    return {
      columns: queryResult.columns.map((c) => c.name),
      rows: queryResult.rows,
    };
  }, [queryResult]);

  // Validation
  const canSave = useMemo(() => {
    if (!chartName.trim()) return false;
    if (!selectedQueryId) return false;
    if (!chartType) return false;
    const validation = dataMapping.validateForChartType(chartType);
    return validation.valid;
  }, [chartName, selectedQueryId, chartType, dataMapping]);

  // Handlers
  const handleQueryChange = useCallback((queryId: string) => {
    setSelectedQueryId(queryId === '__none__' ? null : queryId);
    // Reset mapping when query changes
    setDataMapping(DataMapping.empty());
  }, []);

  const handleChartTypeChange = useCallback((type: ChartType) => {
    setChartType(type);
    // Reset mapping when chart type changes
    setDataMapping(DataMapping.empty());
  }, []);

  const handleMappingChange = useCallback((mapping: DataMapping) => {
    setDataMapping(mapping);
  }, []);

  const handleOptionsChange = useCallback((options: ChartOptions) => {
    setChartOptions(options);
  }, []);

  const handleReset = useCallback(() => {
    if (existingChart && !isNew) {
      // Reset to original values
      setChartName(existingChart.name);
      setChartDescription(existingChart.description ?? '');
      setSelectedQueryId(existingChart.queryId as string);
      setChartType(existingChart.type);
      setDataMapping(existingChart.mapping);
      setChartOptions(existingChart.options);
    } else {
      // Reset to empty
      setChartName('');
      setChartDescription('');
      setSelectedQueryId(null);
      setChartType(null);
      setDataMapping(DataMapping.empty());
      setChartOptions(null);
    }
    toast.success('Reset to original values');
  }, [existingChart, isNew]);

  const handleSave = useCallback(async () => {
    if (!canSave || !chartType || !selectedQueryId) return;

    setIsSaving(true);
    setError(null);

    try {
      const db = getDuckDBService();
      const chartRepository = getDuckDBChartRepository(db);

      let chart: Chart;

      if (existingChart && !isNew) {
        // Update existing chart using mutation methods
        existingChart.rename(chartName);
        existingChart.setDescription(chartDescription || null);
        existingChart.setType(chartType);
        existingChart.setMapping(dataMapping);
        existingChart.setOptions(chartOptions ?? ChartOptions.defaultFor(chartType));
        chart = existingChart;
      } else {
        // Create new chart
        chart = Chart.create({
          name: chartName,
          description: chartDescription || null,
          queryId: createQueryId(selectedQueryId),
          type: chartType,
          mapping: dataMapping,
          options: chartOptions ?? ChartOptions.defaultFor(chartType),
        });
      }

      await chartRepository.save(chart);
      await saveChartToStore(chart);

      toast.success(isNew ? 'Chart created successfully' : 'Chart updated successfully');

      if (isNew) {
        navigate(`/charts/${chart.id}`, { replace: true });
      }
    } catch (err) {
      console.error('Failed to save chart:', err);
      const message = err instanceof Error ? err.message : 'Failed to save chart';
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }, [
    canSave,
    chartType,
    selectedQueryId,
    chartName,
    chartDescription,
    dataMapping,
    chartOptions,
    existingChart,
    isNew,
    saveChartToStore,
    navigate,
  ]);

  const handleSaveAsNew = useCallback(async () => {
    if (!canSave || !chartType || !selectedQueryId) return;

    setIsSaving(true);
    setError(null);

    try {
      const db = getDuckDBService();
      const chartRepository = getDuckDBChartRepository(db);

      // Create new chart with "(Copy)" suffix if name matches original
      const newName =
        existingChart && chartName === existingChart.name ? `${chartName} (Copy)` : chartName;

      const chart = Chart.create({
        name: newName,
        description: chartDescription || null,
        queryId: createQueryId(selectedQueryId),
        type: chartType,
        mapping: dataMapping,
        options: chartOptions ?? ChartOptions.defaultFor(chartType),
      });

      await chartRepository.save(chart);
      await saveChartToStore(chart);

      toast.success('Chart saved as new');
      navigate(`/charts/${chart.id}`, { replace: true });
    } catch (err) {
      console.error('Failed to save chart:', err);
      const message = err instanceof Error ? err.message : 'Failed to save chart';
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }, [
    canSave,
    chartType,
    selectedQueryId,
    chartName,
    chartDescription,
    dataMapping,
    chartOptions,
    existingChart,
    saveChartToStore,
    navigate,
  ]);

  // Loading state
  if (isLoading) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-[600px]" />
          <Skeleton className="h-[600px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/charts">Charts</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <ChevronRight className="h-4 w-4" />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>{isNew ? 'New Chart' : chartName || 'Edit Chart'}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/charts')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{isNew ? 'Create Chart' : 'Edit Chart'}</h1>
            <p className="text-sm text-muted-foreground">
              {isNew ? 'Build a visualization from your saved queries' : `Editing: ${chartName}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowConfigPanel(!showConfigPanel)}>
            {showConfigPanel ? (
              <PanelLeftClose className="mr-2 h-4 w-4" />
            ) : (
              <PanelLeftOpen className="mr-2 h-4 w-4" />
            )}
            {showConfigPanel ? 'Hide Panel' : 'Show Panel'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowPreview(!showPreview)}>
            {showPreview ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}
            {showPreview ? 'Hide Preview' : 'Show Preview'}
          </Button>
          <Button variant="outline" size="sm" onClick={handleReset}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
          {!isNew && (
            <Button variant="outline" onClick={handleSaveAsNew} disabled={!canSave || isSaving}>
              {isSaving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Copy className="mr-2 h-4 w-4" />
              )}
              Save as New
            </Button>
          )}
          <Button onClick={handleSave} disabled={!canSave || isSaving}>
            {isSaving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {isNew ? 'Create' : 'Save'}
          </Button>
        </div>
      </div>

      {/* Error display */}
      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-4">
            <p className="text-destructive text-sm">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Main content */}
      <div
        className={`grid gap-6 ${showConfigPanel && showPreview ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}
      >
        {/* Left Panel - Configuration */}
        {showConfigPanel && (
          <div className="space-y-4">
            {/* Chart Info */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Chart Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="chart-name">
                    Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="chart-name"
                    placeholder="Enter chart name..."
                    value={chartName}
                    onChange={(e) => setChartName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="chart-description">Description</Label>
                  <Textarea
                    id="chart-description"
                    placeholder="Optional description..."
                    value={chartDescription}
                    onChange={(e) => setChartDescription(e.target.value)}
                    rows={2}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Data Source */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Data Source</CardTitle>
                <CardDescription>Select a saved query as the data source</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="query-select">
                    Query <span className="text-destructive">*</span>
                  </Label>
                  <Select value={selectedQueryId ?? '__none__'} onValueChange={handleQueryChange}>
                    <SelectTrigger id="query-select">
                      <SelectValue placeholder="Select a query..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Select a query...</SelectItem>
                      {queries.map((query) => (
                        <SelectItem key={query.id} value={query.id}>
                          {query.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {isExecutingQuery && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading query data...
                  </div>
                )}
                {queryResult && (
                  <div className="text-sm text-muted-foreground">
                    {queryResult.rowCount} rows, {queryResult.columns.length} columns
                    {queryResult.truncated && ' (truncated)'}
                  </div>
                )}
                {queries.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No saved queries available.{' '}
                    <Link to="/queries/new" className="text-primary hover:underline">
                      Create a query
                    </Link>
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Chart Type */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Chart Type</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartTypeSelector
                  selectedType={chartType}
                  onTypeSelect={handleChartTypeChange}
                  columnCount={queryColumns.length}
                  recommendedTypes={recommendedChartTypes}
                />
              </CardContent>
            </Card>

            {/* Configuration Tabs */}
            {chartType && selectedQueryId && (
              <Card>
                <CardHeader className="pb-3">
                  <Tabs
                    value={activeConfigTab}
                    onValueChange={(v) => setActiveConfigTab(v as 'mapping' | 'style')}
                  >
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="mapping">Data Mapping</TabsTrigger>
                      <TabsTrigger value="style">Style</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </CardHeader>
                <CardContent>
                  <Tabs value={activeConfigTab}>
                    <TabsContent value="mapping" className="mt-0">
                      <ScrollArea className="h-[400px] pr-4">
                        <DataMappingPanel
                          chartType={chartType}
                          mapping={dataMapping}
                          columns={queryColumns}
                          onMappingChange={handleMappingChange}
                          sampleData={sampleData}
                        />
                      </ScrollArea>
                    </TabsContent>
                    <TabsContent value="style" className="mt-0">
                      <ScrollArea className="h-[400px] pr-4">
                        {chartOptions && (
                          <ChartConfigPanel
                            chartType={chartType}
                            options={chartOptions}
                            onOptionsChange={handleOptionsChange}
                          />
                        )}
                      </ScrollArea>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Right Panel - Preview */}
        {showPreview && (
          <div className="space-y-4">
            <Card className="h-full min-h-[600px]">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Preview</CardTitle>
                  <div className="flex items-center gap-2">
                    {chartType && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{CHART_TYPE_INFO[chartType].icon}</span>
                        <span>{CHART_TYPE_INFO[chartType].label}</span>
                      </div>
                    )}
                    {previewChart && queryResult && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsFullscreen(true)}
                        title="Fullscreen"
                      >
                        <Maximize2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="h-[calc(100%-80px)]">
                {!selectedQueryId && (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    Select a query to visualize
                  </div>
                )}
                {selectedQueryId && !chartType && (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    Select a chart type
                  </div>
                )}
                {selectedQueryId && chartType && isExecutingQuery && (
                  <div className="flex h-full items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                )}
                {selectedQueryId &&
                  chartType &&
                  !isExecutingQuery &&
                  previewChart &&
                  queryResult && (
                    <ChartRenderer
                      chart={previewChart}
                      data={chartData}
                      height="100%"
                      className="min-h-[500px]"
                      theme={resolvedTheme}
                    />
                  )}
                {selectedQueryId && chartType && !isExecutingQuery && !queryResult && error && (
                  <div className="flex h-full items-center justify-center text-destructive">
                    Failed to load query data
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Fullscreen Chart Dialog */}
      <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
        <DialogContent className="max-w-[95vw] w-[95vw] h-[90vh] max-h-[90vh] p-0">
          <DialogHeader className="flex flex-row items-center justify-between p-4 border-b">
            <DialogTitle className="flex items-center gap-2">
              {chartType && <span>{CHART_TYPE_INFO[chartType].icon}</span>}
              {chartName || 'Chart Preview'}
            </DialogTitle>
            <Button variant="ghost" size="icon" onClick={() => setIsFullscreen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </DialogHeader>
          <div className="flex-1 p-4 h-[calc(90vh-80px)]">
            {previewChart && queryResult && (
              <ChartRenderer
                chart={previewChart}
                data={chartData}
                height="100%"
                className="h-full"
                theme={resolvedTheme}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * Get the type-specific options type for a chart type
 */
function getTypeSpecificType(chartType: ChartType): 'line' | 'bar' | 'pie' | 'scatter' | 'area' {
  switch (chartType) {
    case ChartType.LINE:
      return 'line';
    case ChartType.BAR:
    case ChartType.HORIZONTAL_BAR:
      return 'bar';
    case ChartType.PIE:
    case ChartType.DONUT:
      return 'pie';
    case ChartType.SCATTER:
      return 'scatter';
    case ChartType.AREA:
      return 'area';
    default:
      return 'line';
  }
}

export default ChartBuilderPage;
