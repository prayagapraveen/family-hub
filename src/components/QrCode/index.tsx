import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, Platform } from 'react-native';
import QRCode from 'qrcode';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface QrCodeProps {
  value: string;
  size?: number;
  label?: string;
  expandable?: boolean;
}

export function QrCode({ value, size = 100, label, expandable = true }: QrCodeProps) {
  const [thumbSvg, setThumbSvg] = useState<string>('');
  const [expandedSvg, setExpandedSvg] = useState<string>('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    QRCode.toString(value, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 1,
      width: size,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then((svg) => {
        if (!cancelled) setThumbSvg(svg);
      })
      .catch(() => {
        if (!cancelled) setThumbSvg('');
      });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    QRCode.toString(value, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 320,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then((svg) => {
        if (!cancelled) setExpandedSvg(svg);
      })
      .catch(() => {
        if (!cancelled) setExpandedSvg('');
      });
    return () => {
      cancelled = true;
    };
  }, [open, value]);

  const renderSvg = (svg: string, w: number, h: number) => {
    if (Platform.OS !== 'web') {
      return (
        <View
          style={[
            styles.placeholder,
            { width: w, height: h, borderRadius: borderRadius.sm },
          ]}
        >
          <Text style={styles.placeholderText}>QR</Text>
        </View>
      );
    }
    return (
      <View
        style={{ width: w, height: h }}
        // @ts-ignore react-native-web supports dangerouslySetInnerHTML on View
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  };

  const inner = renderSvg(thumbSvg, size, size);

  return (
    <View style={styles.wrap}>
      {expandable ? (
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Expand QR code"
          style={({ hovered }: { hovered?: boolean }) => [
            styles.thumb,
            hovered && styles.thumbHover,
          ]}
        >
          {inner}
        </Pressable>
      ) : (
        <View style={styles.thumb}>{inner}</View>
      )}
      {label ? <Text style={styles.label}>{label}</Text> : null}

      {expandable ? (
        <Modal
          visible={open}
          transparent
          animationType="fade"
          onRequestClose={() => setOpen(false)}
        >
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
            <View style={styles.expandedCard} onStartShouldSetResponder={() => true}>
              {renderSvg(expandedSvg, 320, 320)}
              <Text style={styles.expandedHint}>Tap anywhere to close</Text>
            </View>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.xs },
  thumb: {
    padding: spacing.xs,
    backgroundColor: '#fff',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumbHover: { borderColor: colors.primary },
  label: { ...typography.caption, color: colors.textSecondary },
  placeholder: {
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: { ...typography.caption, color: colors.textMuted },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  expandedCard: {
    backgroundColor: '#fff',
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  expandedHint: { ...typography.caption, color: colors.textMuted },
});
