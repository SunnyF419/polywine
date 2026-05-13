import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.polyu.polywine',
  appName: 'PolyWine',
  webDir: 'dist',
  ios: {
    scheme: 'PolyWine'
  }
};

export default config;
