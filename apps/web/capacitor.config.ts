import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "id.tadzkira.app",
  appName: "Tadzkira",
  webDir: "dist",
  android: {
    allowMixedContent: false,
  },
  plugins: {
    SystemBars: {
      insetsHandling: "native",
      style: "DEFAULT",
      hidden: false,
    },
    LocalNotifications: {
      iconColor: "#115736",
    },
  },
};

export default config;
