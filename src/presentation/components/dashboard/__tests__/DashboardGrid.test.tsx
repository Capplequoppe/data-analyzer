/**
 * DashboardGrid Component Tests
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { DashboardLayout, LayoutItem } from '@domain/dashboard';
import type { ChartId } from '@domain/shared';
import { Chart, ChartType } from '@domain/visualization';

import { DashboardGrid, type ChartData } from '../DashboardGrid';

// Mock react-grid-layout since it requires DOM measurements
vi.mock('react-grid-layout/legacy', () => ({
  Responsive: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="responsive-grid">{children}</div>
  ),
  WidthProvider: (Component: React.ComponentType) => Component,
}));

describe('DashboardGrid', () => {
  // Test data - using valid v4 UUIDs (version 4, variant 8-b)
  const mockChartId1 = '11111111-1111-4111-a111-111111111111' as ChartId;
  const mockChartId2 = '22222222-2222-4222-b222-222222222222' as ChartId;

  const mockChart1 = Chart.reconstitute({
    id: mockChartId1,
    name: 'Test Chart 1',
    description: null,
    type: ChartType.BAR,
    queryId: 'query-1',
    mapping: {
      categoryField: 'category',
      valueFields: [{ field: 'value', label: 'Value', color: null }],
      seriesField: null,
      sizeField: null,
      colorField: null,
    },
    options: {
      title: { text: null, show: true, position: 'top' },
      legend: { show: true, position: 'bottom', orientation: 'horizontal' },
      colors: ['#3b82f6', '#10b981'],
      tooltip: { show: true, format: null },
      axis: {
        xAxis: { label: null, show: true, gridLines: true },
        yAxis: { label: null, show: true, gridLines: true },
      },
      typeSpecific: { type: 'none', options: {} },
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const mockChart2 = Chart.reconstitute({
    id: mockChartId2,
    name: 'Test Chart 2',
    description: null,
    type: ChartType.LINE,
    queryId: 'query-2',
    mapping: {
      categoryField: 'date',
      valueFields: [{ field: 'amount', label: 'Amount', color: null }],
      seriesField: null,
      sizeField: null,
      colorField: null,
    },
    options: {
      title: { text: null, show: true, position: 'top' },
      legend: { show: true, position: 'bottom', orientation: 'horizontal' },
      colors: ['#3b82f6', '#10b981'],
      tooltip: { show: true, format: null },
      axis: {
        xAxis: { label: null, show: true, gridLines: true },
        yAxis: { label: null, show: true, gridLines: true },
      },
      typeSpecific: { type: 'none', options: {} },
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const mockChartData: ChartData = {
    columns: ['category', 'value'],
    rows: [
      { category: 'A', value: 10 },
      { category: 'B', value: 20 },
    ],
  };

  let emptyLayout: DashboardLayout;
  let layoutWithItems: DashboardLayout;
  let chartsMap: Map<ChartId, Chart>;
  let chartDataMap: Map<ChartId, ChartData>;

  beforeEach(() => {
    emptyLayout = DashboardLayout.empty();

    const item1 = LayoutItem.create(mockChartId1, 0, 0, 6, 2, 12);
    const item2 = LayoutItem.create(mockChartId2, 6, 0, 6, 2, 12);
    layoutWithItems = DashboardLayout.create(12, 100, [item1, item2]);

    chartsMap = new Map<ChartId, Chart>([
      [mockChartId1, mockChart1],
      [mockChartId2, mockChart2],
    ]);

    chartDataMap = new Map<ChartId, ChartData>([
      [mockChartId1, mockChartData],
      [mockChartId2, mockChartData],
    ]);
  });

  describe('Empty state', () => {
    it('renders empty state when layout has no items', () => {
      render(<DashboardGrid layout={emptyLayout} charts={chartsMap} chartData={chartDataMap} />);

      expect(screen.getByText('This dashboard has no charts yet')).toBeInTheDocument();
    });

    it('renders drop zone in edit mode when empty', () => {
      const onAddChart = vi.fn();

      render(
        <DashboardGrid
          layout={emptyLayout}
          charts={chartsMap}
          chartData={chartDataMap}
          editMode={true}
          onAddChart={onAddChart}
        />
      );

      expect(screen.getByText('Add Chart')).toBeInTheDocument();
    });

    it('calls onAddChart when drop zone is clicked', () => {
      const onAddChart = vi.fn();

      render(
        <DashboardGrid
          layout={emptyLayout}
          charts={chartsMap}
          chartData={chartDataMap}
          editMode={true}
          onAddChart={onAddChart}
        />
      );

      fireEvent.click(screen.getByText('Add Chart'));
      expect(onAddChart).toHaveBeenCalledTimes(1);
    });
  });

  describe('With items', () => {
    it('renders charts when layout has items', () => {
      render(
        <DashboardGrid layout={layoutWithItems} charts={chartsMap} chartData={chartDataMap} />
      );

      expect(screen.getByText('Test Chart 1')).toBeInTheDocument();
      expect(screen.getByText('Test Chart 2')).toBeInTheDocument();
    });

    it('renders responsive grid layout', () => {
      render(
        <DashboardGrid layout={layoutWithItems} charts={chartsMap} chartData={chartDataMap} />
      );

      expect(screen.getByTestId('responsive-grid')).toBeInTheDocument();
    });
  });

  describe('Loading states', () => {
    it('shows loading indicator for loading charts', () => {
      const chartLoading = new Map<ChartId, boolean>([
        [mockChartId1, true],
        [mockChartId2, false],
      ]);

      render(
        <DashboardGrid
          layout={layoutWithItems}
          charts={chartsMap}
          chartData={chartDataMap}
          chartLoading={chartLoading}
        />
      );

      // Should have one loading spinner
      const spinners = document.querySelectorAll('.animate-spin');
      expect(spinners.length).toBe(1);
    });
  });

  describe('Error states', () => {
    it('shows error message for failed charts', () => {
      const chartErrors = new Map<ChartId, Error>([
        [mockChartId1, new Error('Failed to load data')],
      ]);

      render(
        <DashboardGrid
          layout={layoutWithItems}
          charts={chartsMap}
          chartData={chartDataMap}
          chartErrors={chartErrors}
        />
      );

      expect(screen.getByText('Failed to load data')).toBeInTheDocument();
    });

    it('shows retry button for failed charts', () => {
      const chartErrors = new Map<ChartId, Error>([
        [mockChartId1, new Error('Failed to load data')],
      ]);
      const onChartRefresh = vi.fn();

      render(
        <DashboardGrid
          layout={layoutWithItems}
          charts={chartsMap}
          chartData={chartDataMap}
          chartErrors={chartErrors}
          onChartRefresh={onChartRefresh}
        />
      );

      const retryButton = screen.getByText('Retry');
      expect(retryButton).toBeInTheDocument();

      fireEvent.click(retryButton);
      expect(onChartRefresh).toHaveBeenCalledWith(mockChartId1);
    });
  });

  describe('Missing chart', () => {
    it('shows error when chart not found in map', () => {
      const emptyChartsMap = new Map<ChartId, Chart>();

      render(
        <DashboardGrid layout={layoutWithItems} charts={emptyChartsMap} chartData={chartDataMap} />
      );

      const notFoundMessages = screen.getAllByText('Chart not found');
      expect(notFoundMessages.length).toBe(2);
    });
  });

  describe('No data', () => {
    it('shows no data message when chart has empty data', () => {
      const emptyDataMap = new Map<ChartId, ChartData>([[mockChartId1, { columns: [], rows: [] }]]);

      render(
        <DashboardGrid layout={layoutWithItems} charts={chartsMap} chartData={emptyDataMap} />
      );

      // Use getAllByText since both charts will show "No data available"
      const noDataMessages = screen.getAllByText('No data available');
      expect(noDataMessages.length).toBeGreaterThan(0);
    });
  });

  describe('Edit mode', () => {
    it('shows remove button in edit mode', () => {
      const onChartRemove = vi.fn();

      render(
        <DashboardGrid
          layout={layoutWithItems}
          charts={chartsMap}
          chartData={chartDataMap}
          editMode={true}
          onChartRemove={onChartRemove}
        />
      );

      const removeButtons = screen.getAllByTitle('Remove from dashboard');
      expect(removeButtons.length).toBe(2);
    });

    it('calls onChartRemove when remove button is clicked', () => {
      const onChartRemove = vi.fn();

      render(
        <DashboardGrid
          layout={layoutWithItems}
          charts={chartsMap}
          chartData={chartDataMap}
          editMode={true}
          onChartRemove={onChartRemove}
        />
      );

      const removeButtons = screen.getAllByTitle('Remove from dashboard');
      fireEvent.click(removeButtons[0]);

      expect(onChartRemove).toHaveBeenCalledWith(mockChartId1);
    });

    it('shows configure button in edit mode', () => {
      const onChartConfigure = vi.fn();

      render(
        <DashboardGrid
          layout={layoutWithItems}
          charts={chartsMap}
          chartData={chartDataMap}
          editMode={true}
          onChartConfigure={onChartConfigure}
        />
      );

      const configureButtons = screen.getAllByTitle('Configure');
      expect(configureButtons.length).toBe(2);
    });

    it('shows additional drop zone when items exist in edit mode', () => {
      const onAddChart = vi.fn();

      render(
        <DashboardGrid
          layout={layoutWithItems}
          charts={chartsMap}
          chartData={chartDataMap}
          editMode={true}
          onAddChart={onAddChart}
        />
      );

      // Should have Add Chart text in the drop zone
      const addChartTexts = screen.getAllByText('Add Chart');
      expect(addChartTexts.length).toBeGreaterThan(0);
    });
  });

  describe('View mode', () => {
    it('shows expand button in view mode', () => {
      const onChartExpand = vi.fn();

      render(
        <DashboardGrid
          layout={layoutWithItems}
          charts={chartsMap}
          chartData={chartDataMap}
          editMode={false}
          onChartExpand={onChartExpand}
        />
      );

      const expandButtons = screen.getAllByTitle('Expand');
      expect(expandButtons.length).toBe(2);
    });

    it('shows refresh button in view mode', () => {
      const onChartRefresh = vi.fn();

      render(
        <DashboardGrid
          layout={layoutWithItems}
          charts={chartsMap}
          chartData={chartDataMap}
          editMode={false}
          onChartRefresh={onChartRefresh}
        />
      );

      const refreshButtons = screen.getAllByTitle('Refresh');
      expect(refreshButtons.length).toBe(2);
    });
  });

  describe('Custom renderer', () => {
    it('uses custom renderChart function when provided', () => {
      const renderChart = vi.fn(() => <div data-testid="custom-chart">Custom Chart Content</div>);

      render(
        <DashboardGrid
          layout={layoutWithItems}
          charts={chartsMap}
          chartData={chartDataMap}
          renderChart={renderChart}
        />
      );

      const customCharts = screen.getAllByTestId('custom-chart');
      expect(customCharts.length).toBe(2);
      expect(renderChart).toHaveBeenCalledTimes(2);
    });
  });
});
