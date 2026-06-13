import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, TextInput as RNTextInput, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Shop } from '../../types/shopping';
import Button from '../../components/common/Button';
import { confirmDestructive } from '../../utils/confirm';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { shadows } from '../../theme/shadows';

interface Props {
  visible: boolean;
  onClose: () => void;
  shops: Shop[];
  onAdd: (name: string) => void;
  onRename: (shopId: string, name: string) => void;
  onRemove: (shop: Shop) => void;
}

export default function ManageShopsModal({ visible, onClose, shops, onAdd, onRename, onRemove }: Props) {
  const { t } = useTranslation();
  const [newName, setNewName] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const add = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setNewName('');
  };

  const commitRename = (shop: Shop) => {
    const draft = (drafts[shop.id] ?? shop.name).trim();
    if (draft && draft !== shop.name) onRename(shop.id, draft);
  };

  const confirmRemove = (shop: Shop) => {
    confirmDestructive(
      t('manageShops.removeTitle'),
      t('manageShops.removeMsg', { name: shop.name }),
      () => onRemove(shop),
      t('manageShops.remove'),
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.heading}>{t('manageShops.title')}</Text>

            <View style={styles.addRow}>
              <RNTextInput
                style={[styles.input, { flex: 1 }]}
                value={newName}
                onChangeText={setNewName}
                placeholder={t('manageShops.addPlaceholder')}
                placeholderTextColor={colors.textDisabled}
                maxLength={40}
                onSubmitEditing={add}
                accessibilityLabel={t('manageShops.addPlaceholder')}
              />
              <Button title={t('common.add')} onPress={add} size="sm" />
            </View>

            {shops.map((shop) => (
              <View key={shop.id} style={styles.shopRow}>
                <RNTextInput
                  style={[styles.input, { flex: 1 }]}
                  value={drafts[shop.id] ?? shop.name}
                  onChangeText={(v) => setDrafts((d) => ({ ...d, [shop.id]: v }))}
                  onBlur={() => commitRename(shop)}
                  onSubmitEditing={() => commitRename(shop)}
                  maxLength={40}
                  accessibilityLabel={shop.name}
                />
                <Pressable
                  onPress={() => confirmRemove(shop)}
                  accessibilityRole="button"
                  accessibilityLabel={t('manageShops.remove')}
                  style={styles.removeBtn}
                >
                  <Text style={styles.removeText}>{t('manageShops.remove')}</Text>
                </Pressable>
              </View>
            ))}

            {shops.length === 0 ? <Text style={styles.empty}>{t('manageShops.empty')}</Text> : null}

            <View style={styles.doneRow}>
              <Button title={t('common.done')} onPress={onClose} variant="outline" fullWidth />
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  card: { width: '100%', maxWidth: 460, maxHeight: '90%', backgroundColor: colors.surface, borderRadius: borderRadius.lg, ...shadows.md },
  content: { padding: spacing.lg },
  heading: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  shopRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  input: {
    ...typography.body1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    color: colors.text,
    backgroundColor: colors.surface,
    minHeight: 44,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  removeBtn: { padding: spacing.sm },
  removeText: { ...typography.subtitle2, color: colors.error },
  empty: { ...typography.body2, color: colors.textMuted, marginVertical: spacing.md },
  doneRow: { marginTop: spacing.lg },
});
