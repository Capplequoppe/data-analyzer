// Dashboard Bounded Context
// Contains entities and value objects for dashboards and layouts

// Entities
export { Dashboard, type CreateDashboardProps, type ReconstituteDashboardProps } from './entities';

// Value Objects
export {
  DashboardLayout,
  DEFAULT_LAYOUT_CONFIG,
  type DashboardLayoutJSON,
  LayoutItem,
  DEFAULT_LAYOUT_ITEM,
  type LayoutPosition,
  type LayoutItemUpdates,
  type LayoutItemJSON,
} from './value-objects';

// Errors
export {
  DashboardError,
  ChartAlreadyInDashboardError,
  ChartNotInDashboardError,
  LayoutOverlapError,
  LayoutOutOfBoundsError,
  DashboardValidationError,
  LayoutItemValidationError,
} from './errors';
