/**
 * Domain errors for Dashboard bounded context
 */

/**
 * Base error class for dashboard domain errors
 */
export class DashboardError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DashboardError';
  }
}

/**
 * Thrown when attempting to add a chart that is already in the dashboard
 */
export class ChartAlreadyInDashboardError extends DashboardError {
  constructor(chartId: string) {
    super(`Chart '${chartId}' is already in this dashboard`);
    this.name = 'ChartAlreadyInDashboardError';
  }
}

/**
 * Thrown when attempting to operate on a chart not in the dashboard
 */
export class ChartNotInDashboardError extends DashboardError {
  constructor(chartId: string) {
    super(`Chart '${chartId}' is not in this dashboard`);
    this.name = 'ChartNotInDashboardError';
  }
}

/**
 * Thrown when layout items overlap
 */
export class LayoutOverlapError extends DashboardError {
  constructor(chartId1: string, chartId2: string) {
    super(`Layout items for charts '${chartId1}' and '${chartId2}' overlap`);
    this.name = 'LayoutOverlapError';
  }
}

/**
 * Thrown when a layout item is out of grid bounds
 */
export class LayoutOutOfBoundsError extends DashboardError {
  constructor(message: string) {
    super(message);
    this.name = 'LayoutOutOfBoundsError';
  }
}

/**
 * Thrown when dashboard validation fails
 */
export class DashboardValidationError extends DashboardError {
  constructor(message: string) {
    super(message);
    this.name = 'DashboardValidationError';
  }
}

/**
 * Thrown when layout item validation fails
 */
export class LayoutItemValidationError extends DashboardError {
  constructor(message: string) {
    super(message);
    this.name = 'LayoutItemValidationError';
  }
}
