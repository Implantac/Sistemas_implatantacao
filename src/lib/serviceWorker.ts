// @ts-ignore — virtual module provided by vite-plugin-pwa
import { registerSW } from 'virtual:pwa-register';

const updateSW = registerSW({
  onNeedRefresh() {
    // Show a notification to the user asking if they want to refresh
    if (confirm('Nova versão disponível. Atualizar agora?')) {
      updateSW(true);
    }
  },
  onOfflineReady() {
    console.log('App ready to work offline');
  },
  onRegistered(r: any) {
    console.log('Service worker registered');
    // Check for updates every hour
    setInterval(() => {
      r?.update();
    }, 60 * 60 * 1000);
  },
  onRegisterError(error: any) {
    console.error('Service worker registration error', error);
  },
});

export { updateSW };
