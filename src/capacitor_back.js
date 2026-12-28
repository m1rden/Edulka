import { App } from '@capacitor/app';

// Capacitor's native back handler is emitted only while this listener is registered.
if (window.Capacitor?.isNativePlatform?.()) {
  App.addListener('backButton', () => {
    window.dispatchEvent(new CustomEvent('edulka-native-back', {
      detail: { exitApp: () => App.exitApp() }
    }));
  });
}
