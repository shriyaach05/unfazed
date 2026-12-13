// Credentials of the demo therapist the backend creates on startup (see BACKEND/src/services/demoAccount.js).
// Override with VITE_DEMO_EMAIL / VITE_DEMO_PASSWORD, or hide the box with VITE_SHOW_DEMO=false.
export const DEMO = {
  show: import.meta.env.VITE_SHOW_DEMO !== 'false',
  email: import.meta.env.VITE_DEMO_EMAIL || 'demo@unfazed.test',
  password: import.meta.env.VITE_DEMO_PASSWORD || 'Demo@1234',
  // Public pages and private client links the backend creates for the demo therapist.
  slug: 'dr-demo',
  portalPath: '/dr-demo/portal/demo-portal-asha',
  intakePath: '/dr-demo/intake/demo-intake-dev',
};
