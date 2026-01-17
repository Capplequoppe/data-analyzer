import { setupServer } from 'msw/node';

import { handlers } from './handlers';

/**
 * MSW server instance for Node.js environment (tests).
 * This intercepts network requests during test execution.
 */
export const server = setupServer(...handlers);
