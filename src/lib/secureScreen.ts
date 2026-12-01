import { Capacitor, registerPlugin } from "@capacitor/core";

type SecureScreenPlugin = {
  setEnabled(options: { enabled: boolean }): Promise<void>;
};

const SecureScreen = registerPlugin<SecureScreenPlugin>("SecureScreen");

export function setSecureScreen(enabled: boolean) {
  if (Capacitor.isNativePlatform()) {
    return SecureScreen.setEnabled({ enabled });
  }
  return Promise.resolve();
}
