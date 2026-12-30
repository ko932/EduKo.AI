export const triggerVibrate = (duration: number | number[] = 50) => {
  if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
    try {
      window.navigator.vibrate(duration);
    } catch (e) {
      console.warn("Vibration feedback failed:", e);
    }
  }
};
