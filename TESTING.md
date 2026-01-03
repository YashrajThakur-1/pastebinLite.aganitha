# Testing Documentation

This project uses Jest for comprehensive testing of the Pastebin application.

## Test Coverage

The test suite covers:
- **97.95% overall code coverage**
- 100% coverage for utility functions and database operations
- 96.77% coverage for main application endpoints

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Run tests with coverage report
```bash
npm run test:coverage
```

## Test Files

### 1. `lib/db.test.js` - Database Operations Tests
Tests the file-based key-value storage system:
- **get()** - Reading data from storage
  - Returns parsed JSON when file exists
  - Returns null for non-existent files
  - Handles file system errors appropriately
  - Replaces colons with underscores in key names
  - Creates data directory if missing

- **set()** - Writing data to storage
  - Writes string values to files
  - Stringifies objects before writing
  - Handles write errors
  - Creates data directory if needed

- **expire()** - TTL functionality
  - Schedules file deletion after specified time
  - Handles missing files gracefully during expiration
  - Supports multiple concurrent expirations

**Total: 11 tests**

### 2. `lib/utils.test.js` - Utility Functions Tests
Tests helper functions used throughout the application:

- **getCurrentTime()** - Time handling
  - Returns current timestamp in normal mode
  - Supports TEST_MODE with custom timestamps via headers
  - Handles invalid input gracefully

- **escapeHtml()** - XSS protection
  - Escapes all special HTML characters (&, <, >, ", ')
  - Prevents script injection attacks
  - Handles empty strings and normal text

- **isPasteExpired()** - Expiration checking
  - Correctly identifies expired pastes
  - Handles pastes without expiration
  - Edge cases with exact timestamp matches

- **isPasteViewLimitExceeded()** - View limit checking
  - Tracks view counts accurately
  - Handles unlimited views (null max_views)
  - Edge cases with zero and exceeded limits

- **isPasteAvailable()** - Availability checking
  - Combines expiration and view limit checks
  - Validates null/undefined pastes
  - Multiple availability scenarios

**Total: 29 tests**

### 3. `index.test.js` - API Endpoints Tests
Tests all HTTP endpoints and application logic:

- **GET /api/healthz** - Health check endpoint
  - Returns ok:true when database is accessible
  - Returns ok:false on database errors

- **POST /api/pastes** - Create paste endpoint
  - Creates pastes with valid content
  - Validates required fields
  - Validates ttl_seconds parameter
  - Validates max_views parameter
  - Supports both TTL and view limits
  - Handles database errors gracefully

- **GET /api/pastes/:id** - Fetch paste API
  - Returns paste content when available
  - Returns 404 for non-existent pastes
  - Increments view count on access
  - Returns 404 when paste is expired
  - Returns 404 when view limit exceeded
  - Calculates remaining views correctly
  - Handles last view consumption
  - Formats timestamps as ISO strings
  - Handles database errors

- **GET /p/:id** - HTML paste view
  - Renders HTML page for existing pastes
  - Returns 404 HTML page for missing pastes
  - Escapes HTML content to prevent XSS
  - Displays expiry metadata when present
  - Displays remaining views when applicable
  - Increments view count for HTML views

**Total: 36 tests**

## Test Configuration

### Jest Configuration (`package.json`)
```json
{
  "jest": {
    "testEnvironment": "node",
    "transform": {},
    "testMatch": ["**/*.test.js"],
    "setupFilesAfterEnv": ["./jest.setup.js"],
    "collectCoverageFrom": [
      "index.js",
      "lib/**/*.js",
      "!lib/**/*.test.js",
      "!node_modules/**"
    ]
  }
}
```

### Setup File (`jest.setup.js`)
- Sets PORT to 0 to avoid conflicts during testing
- Can be extended to suppress console output if needed

## Mocking Strategy

### ES Modules Mocking
Since this project uses ES modules (`"type": "module"`), mocking requires special handling:

1. **File System Mocking** (`db.test.js`):
   ```javascript
   jest.unstable_mockModule('fs', () => ({
     promises: mockFs
   }));
   ```

2. **Database Mocking** (`index.test.js`):
   ```javascript
   jest.unstable_mockModule('./lib/db.js', () => ({
     getKVClient: mockGetKVClient
   }));
   ```

3. **Third-party Mocking** (nanoid):
   ```javascript
   jest.unstable_mockModule('nanoid', () => ({
     customAlphabet: () => mockNanoid
   }));
   ```

## Test Best Practices

1. **Isolation**: Each test is independent and doesn't rely on other tests
2. **Mocking**: External dependencies are mocked to ensure fast, reliable tests
3. **Edge Cases**: Tests cover normal operation, error cases, and edge cases
4. **Async Handling**: All async operations use proper async/await syntax
5. **Cleanup**: Mock functions are cleared before each test using `beforeEach`

## Common Issues

### Worker Process Warning
You may see a warning about worker processes not exiting gracefully. This is due to the Express server running in the test environment and is expected behavior. The tests still pass correctly.

### Experimental VM Modules Warning
Jest uses experimental VM modules for ES module support. This warning can be ignored - the tests work correctly.

## Adding New Tests

When adding new functionality:

1. Create test cases in the appropriate test file
2. Mock external dependencies
3. Test both success and error scenarios
4. Verify edge cases
5. Run `npm run test:coverage` to ensure coverage remains high

## Test Output Example

```
Test Suites: 3 passed, 3 total
Tests:       76 passed, 76 total
Snapshots:   0 total
Time:        2.836 s

Coverage:
File         | % Stmts | % Branch | % Funcs | % Lines
-------------|---------|----------|---------|--------
All files    |   97.95 |    93.82 |     100 |   97.91
index.js     |   96.77 |    91.52 |     100 |   96.73
lib/db.js    |     100 |      100 |     100 |     100
lib/utils.js |     100 |      100 |     100 |     100
```

## Dependencies

Testing dependencies installed:
- `jest` - Testing framework
- `@types/jest` - TypeScript definitions for better IDE support
- `supertest` - HTTP assertions for API testing

All test dependencies are in `devDependencies` and won't be included in production builds.
