import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.wilson.chibimate',
  appName: 'ChibiMate',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#090d16',
    adjustMarginsForEdgeToEdge: 'disable',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#00000000',
    },
    SystemBars: {
      insetsHandling: 'disable',
      style: 'DARK',
      hidden: true,
    },
    EdgeToEdge: {
      backgroundColor: '#00000000',
    },
    GoogleAuth: {
      scopes: ['profile', 'email'],
      serverClientId:
        'YOUR_GOOGLE_WEB_CLIENT_ID.apps.googleusercontent.com',
      forceCodeForRefreshToken: true,
    },
  },
};

export default config;
