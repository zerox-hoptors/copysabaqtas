import type { CapacitorConfig } from '@capacitor/cli';

// The app is a thin shell around the live site, so whatever is added to the
// site shows up in the app at once, with no new build. SITE_URL overrides the
// address for a test build against another deployment.
const url = process.env.SITE_URL || 'https://sabaq-time.vercel.app';

const config: CapacitorConfig = {
  appId: 'kz.sabaqtime.app',
  appName: 'Sabaq-time',
  webDir: 'dist',
  server: { url, cleartext: false, androidScheme: 'https' },
};

export default config;
