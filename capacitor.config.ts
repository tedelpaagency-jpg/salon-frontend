import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tedelpa.ateneasalon',
  appName: 'Atenea Salon',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
