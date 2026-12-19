import { Vibration } from 'react-native';
import * as ExpoHaptics from 'expo-haptics';

function safeCall(fn, fallbackMs = 10) {
  try {
    const res = fn?.();
    if (res && typeof res.catch === 'function') {
      res.catch(() => {
        try {
          if (fallbackMs > 0) Vibration.vibrate(fallbackMs);
        } catch {
          // ignore
        }
      });
    }
  } catch {
    try {
      if (fallbackMs > 0) Vibration.vibrate(fallbackMs);
    } catch {
      // ignore
    }
  }
}

export const haptic = {
  selection() {
    safeCall(() => ExpoHaptics.selectionAsync(), 8);
  },
  light() {
    safeCall(() => ExpoHaptics.impactAsync(ExpoHaptics.ImpactFeedbackStyle.Light), 10);
  },
  medium() {
    safeCall(() => ExpoHaptics.impactAsync(ExpoHaptics.ImpactFeedbackStyle.Medium), 14);
  },
  heavy() {
    safeCall(() => ExpoHaptics.impactAsync(ExpoHaptics.ImpactFeedbackStyle.Heavy), 20);
  },
  success() {
    safeCall(() => ExpoHaptics.notificationAsync(ExpoHaptics.NotificationFeedbackType.Success), 18);
  },
  warning() {
    safeCall(() => ExpoHaptics.notificationAsync(ExpoHaptics.NotificationFeedbackType.Warning), 18);
  },
  error() {
    safeCall(() => ExpoHaptics.notificationAsync(ExpoHaptics.NotificationFeedbackType.Error), 24);
  },
};
