/**
 * SampleDataService
 *
 * Creates sample data for onboarding new users.
 * Includes customers, orders, products tables with relationships,
 * sample queries, charts, and a dashboard.
 */

// Sample customers data
export const SAMPLE_CUSTOMERS = [
  {
    id: 1,
    name: 'Acme Corp',
    email: 'contact@acme.com',
    country: 'USA',
    tier: 'Enterprise',
    created_at: '2024-01-15',
  },
  {
    id: 2,
    name: 'TechStart Inc',
    email: 'hello@techstart.io',
    country: 'USA',
    tier: 'Startup',
    created_at: '2024-02-20',
  },
  {
    id: 3,
    name: 'Global Systems',
    email: 'info@globalsys.com',
    country: 'UK',
    tier: 'Enterprise',
    created_at: '2024-01-08',
  },
  {
    id: 4,
    name: 'DataFlow Ltd',
    email: 'sales@dataflow.co',
    country: 'Germany',
    tier: 'Business',
    created_at: '2024-03-01',
  },
  {
    id: 5,
    name: 'CloudNine',
    email: 'support@cloudnine.io',
    country: 'Canada',
    tier: 'Startup',
    created_at: '2024-02-14',
  },
  {
    id: 6,
    name: 'Mega Industries',
    email: 'corp@mega.com',
    country: 'USA',
    tier: 'Enterprise',
    created_at: '2024-01-22',
  },
  {
    id: 7,
    name: 'Swift Solutions',
    email: 'team@swift.dev',
    country: 'Australia',
    tier: 'Business',
    created_at: '2024-03-10',
  },
  {
    id: 8,
    name: 'Nordic Tech',
    email: 'hello@nordic.tech',
    country: 'Sweden',
    tier: 'Business',
    created_at: '2024-02-28',
  },
  {
    id: 9,
    name: 'Pacific Partners',
    email: 'contact@pacific.co',
    country: 'Japan',
    tier: 'Enterprise',
    created_at: '2024-01-30',
  },
  {
    id: 10,
    name: 'StartupHub',
    email: 'info@startuphub.io',
    country: 'USA',
    tier: 'Startup',
    created_at: '2024-03-15',
  },
];

// Sample products data
export const SAMPLE_PRODUCTS = [
  { id: 1, name: 'Basic Plan', category: 'Subscription', price: 29.99, active: true },
  { id: 2, name: 'Pro Plan', category: 'Subscription', price: 99.99, active: true },
  { id: 3, name: 'Enterprise Plan', category: 'Subscription', price: 299.99, active: true },
  { id: 4, name: 'API Access', category: 'Add-on', price: 49.99, active: true },
  { id: 5, name: 'Premium Support', category: 'Add-on', price: 79.99, active: true },
  { id: 6, name: 'Data Export', category: 'Add-on', price: 19.99, active: true },
  { id: 7, name: 'White Label', category: 'Add-on', price: 199.99, active: true },
  { id: 8, name: 'Training Session', category: 'Service', price: 500.0, active: true },
  { id: 9, name: 'Consulting Hour', category: 'Service', price: 150.0, active: true },
  { id: 10, name: 'Legacy Plan', category: 'Subscription', price: 49.99, active: false },
];

// Sample orders data
export const SAMPLE_ORDERS = [
  {
    id: 1,
    customer_id: 1,
    product_id: 3,
    quantity: 1,
    total: 299.99,
    status: 'completed',
    order_date: '2024-01-20',
  },
  {
    id: 2,
    customer_id: 1,
    product_id: 4,
    quantity: 1,
    total: 49.99,
    status: 'completed',
    order_date: '2024-01-20',
  },
  {
    id: 3,
    customer_id: 2,
    product_id: 1,
    quantity: 1,
    total: 29.99,
    status: 'completed',
    order_date: '2024-02-25',
  },
  {
    id: 4,
    customer_id: 3,
    product_id: 3,
    quantity: 1,
    total: 299.99,
    status: 'completed',
    order_date: '2024-01-15',
  },
  {
    id: 5,
    customer_id: 3,
    product_id: 5,
    quantity: 1,
    total: 79.99,
    status: 'completed',
    order_date: '2024-01-15',
  },
  {
    id: 6,
    customer_id: 4,
    product_id: 2,
    quantity: 1,
    total: 99.99,
    status: 'completed',
    order_date: '2024-03-05',
  },
  {
    id: 7,
    customer_id: 5,
    product_id: 1,
    quantity: 1,
    total: 29.99,
    status: 'completed',
    order_date: '2024-02-18',
  },
  {
    id: 8,
    customer_id: 6,
    product_id: 3,
    quantity: 1,
    total: 299.99,
    status: 'completed',
    order_date: '2024-01-28',
  },
  {
    id: 9,
    customer_id: 6,
    product_id: 7,
    quantity: 1,
    total: 199.99,
    status: 'pending',
    order_date: '2024-03-20',
  },
  {
    id: 10,
    customer_id: 7,
    product_id: 2,
    quantity: 1,
    total: 99.99,
    status: 'completed',
    order_date: '2024-03-12',
  },
  {
    id: 11,
    customer_id: 8,
    product_id: 2,
    quantity: 1,
    total: 99.99,
    status: 'completed',
    order_date: '2024-03-01',
  },
  {
    id: 12,
    customer_id: 9,
    product_id: 3,
    quantity: 1,
    total: 299.99,
    status: 'completed',
    order_date: '2024-02-05',
  },
  {
    id: 13,
    customer_id: 9,
    product_id: 8,
    quantity: 2,
    total: 1000.0,
    status: 'completed',
    order_date: '2024-02-10',
  },
  {
    id: 14,
    customer_id: 10,
    product_id: 1,
    quantity: 1,
    total: 29.99,
    status: 'pending',
    order_date: '2024-03-18',
  },
  {
    id: 15,
    customer_id: 1,
    product_id: 9,
    quantity: 3,
    total: 450.0,
    status: 'completed',
    order_date: '2024-02-15',
  },
];

/**
 * Generate CSV content from data array
 */
export function generateCSV<T extends Record<string, unknown>>(data: T[]): string {
  if (data.length === 0) return '';

  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers
      .map((header) => {
        const value = row[header];
        // Escape quotes and wrap in quotes if contains comma
        const str = String(value ?? '');
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      })
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

/**
 * Get sample data as CSV files
 */
export function getSampleDataCSV(): { name: string; content: string }[] {
  return [
    { name: 'customers.csv', content: generateCSV(SAMPLE_CUSTOMERS) },
    { name: 'products.csv', content: generateCSV(SAMPLE_PRODUCTS) },
    { name: 'orders.csv', content: generateCSV(SAMPLE_ORDERS) },
  ];
}

/**
 * Sample query definitions for onboarding
 */
export const SAMPLE_QUERIES = [
  {
    name: 'Revenue by Country',
    description: 'Total revenue grouped by customer country',
    sourceTable: 'orders',
    selectedColumns: ['country', 'total'],
    joins: [
      { table: 'customers', type: 'inner' as const, on: { left: 'customer_id', right: 'id' } },
    ],
    aggregations: [{ column: 'total', function: 'sum' as const, alias: 'total_revenue' }],
    groupBy: ['country'],
    orderBy: [{ column: 'total_revenue', direction: 'desc' as const }],
  },
  {
    name: 'Top Products',
    description: 'Best selling products by order count',
    sourceTable: 'orders',
    selectedColumns: ['name', 'category'],
    joins: [{ table: 'products', type: 'inner' as const, on: { left: 'product_id', right: 'id' } }],
    aggregations: [{ column: 'id', function: 'count' as const, alias: 'order_count' }],
    groupBy: ['name', 'category'],
    orderBy: [{ column: 'order_count', direction: 'desc' as const }],
    limit: 10,
  },
  {
    name: 'Monthly Revenue',
    description: 'Revenue trend over time',
    sourceTable: 'orders',
    selectedColumns: ['order_date', 'total'],
    aggregations: [{ column: 'total', function: 'sum' as const, alias: 'monthly_revenue' }],
    groupBy: ['order_date'],
    orderBy: [{ column: 'order_date', direction: 'asc' as const }],
  },
  {
    name: 'Customer Tiers',
    description: 'Customer count by tier',
    sourceTable: 'customers',
    selectedColumns: ['tier'],
    aggregations: [{ column: 'id', function: 'count' as const, alias: 'customer_count' }],
    groupBy: ['tier'],
    orderBy: [{ column: 'customer_count', direction: 'desc' as const }],
  },
];

/**
 * Sample chart configurations
 */
export const SAMPLE_CHARTS = [
  {
    name: 'Revenue by Country',
    type: 'bar' as const,
    queryName: 'Revenue by Country',
    mapping: { categoryField: 'country', valueField: 'total_revenue' },
  },
  {
    name: 'Top Products',
    type: 'horizontal-bar' as const,
    queryName: 'Top Products',
    mapping: { categoryField: 'name', valueField: 'order_count' },
  },
  {
    name: 'Monthly Revenue Trend',
    type: 'line' as const,
    queryName: 'Monthly Revenue',
    mapping: { categoryField: 'order_date', valueField: 'monthly_revenue' },
  },
  {
    name: 'Customer Distribution',
    type: 'pie' as const,
    queryName: 'Customer Tiers',
    mapping: { categoryField: 'tier', valueField: 'customer_count' },
  },
];

/**
 * Check if sample data is already loaded
 */
export function isSampleDataLoaded(tableNames: string[]): boolean {
  return (
    tableNames.includes('customers') &&
    tableNames.includes('products') &&
    tableNames.includes('orders')
  );
}

export default {
  SAMPLE_CUSTOMERS,
  SAMPLE_PRODUCTS,
  SAMPLE_ORDERS,
  SAMPLE_QUERIES,
  SAMPLE_CHARTS,
  generateCSV,
  getSampleDataCSV,
  isSampleDataLoaded,
};
