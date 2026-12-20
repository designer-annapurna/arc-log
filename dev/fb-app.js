// Mock of firebase-app.js for the Playwright tests: keeps the app name (the admin app uses its own name, see v65).
export const initializeApp = (config, name = '[DEFAULT]') => ({ config, name });
