import { Platform, Alert } from 'react-native';

/**
 * Cross-platform destructive confirmation. On web, react-native-web's
 * `Alert.alert` does not render, so use the browser's native `confirm`;
 * on native, use `Alert`.
 */
export function confirmDestructive(
  title: string,
  message: string,
  onConfirm: () => void,
  confirmLabel = 'Delete',
): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
