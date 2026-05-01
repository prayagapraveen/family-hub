export const isWeb = (): boolean => typeof window !== 'undefined' && typeof document !== 'undefined';

export const isIosSafari = (): boolean => {
  if (!isWeb()) return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIos && isSafari;
};

export const isStandalonePwa = (): boolean => {
  if (!isWeb()) return false;
  const standaloneMatch = window.matchMedia?.('(display-mode: standalone)').matches;
  // iOS Safari sets navigator.standalone when launched from home screen
  const iosStandalone = (window.navigator as any).standalone === true;
  return standaloneMatch || iosStandalone;
};

export const needsIosInstallPrompt = (): boolean => isIosSafari() && !isStandalonePwa();
