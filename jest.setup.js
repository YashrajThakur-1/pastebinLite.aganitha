// Jest setup file for test environment configuration
// This ensures tests don't interfere with each other

// Use a different port for testing to avoid conflicts
process.env.PORT = '0'; // Use random available port

// Suppress console output during tests (optional)
// Uncomment these lines if you want cleaner test output
// global.console = {
//   ...console,
//   log: jest.fn(),
//   error: jest.fn(),
//   warn: jest.fn(),
//   info: jest.fn(),
//   debug: jest.fn(),
// };
