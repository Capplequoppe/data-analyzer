import { http, HttpResponse } from 'msw';

/**
 * MSW request handlers for mocking API responses in tests.
 * Add handlers here for any external APIs or services the app interacts with.
 *
 * Note: DuckDB-WASM runs entirely in the browser, so we don't need to mock
 * HTTP requests for DuckDB operations. These handlers are for mocking any
 * external services the application might use.
 */
export const handlers = [
  // Example handler for a hypothetical data source endpoint
  http.get('/api/datasources', () => {
    return HttpResponse.json([
      { id: '1', name: 'Sample CSV', type: 'csv' },
      { id: '2', name: 'Sample JSON', type: 'json' },
    ]);
  }),

  // Example handler for file metadata
  http.get('/api/files/:fileId', ({ params }) => {
    const { fileId } = params;
    return HttpResponse.json({
      id: fileId,
      name: `file-${fileId}.csv`,
      size: 1024,
      uploadedAt: new Date().toISOString(),
    });
  }),
];
