import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.loopsocial.app",
  appName: "Loop App",
  webDir: "dist/public",
  android: {
    allowMixedContent: false,
  },
  server: {
    url: "http://10.211.197.95:3000",
    cleartext: true,
    allowNavigation: ["10.211.197.95"],
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
    SystemBars: {
      initialViewportFitValueHint: "cover",
      insetsHandling: "css",
    },
  },
};

export default config;
