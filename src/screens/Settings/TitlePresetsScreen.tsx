import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  fetchTitlePresets,
  createTitlePreset,
  deleteTitlePresetThunk,
} from '../../store/slices/titlePresetsSlice';
import { selectFamilyId } from '../../store/slices/familySlice';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import LoadingIndicator from '../../components/LoadingIndicator';
import { confirmDestructive } from '../../utils/confirm';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { TitlePreset } from '../../types/titlePreset';

const sourceBadgeKey: Record<TitlePreset['source'], string> = {
  default: 'titlePresets.badgeDefault',
  user: 'titlePresets.badgeCustom',
  auto: 'titlePresets.badgeAuto',
};

export default function TitlePresetsScreen() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.uid);
  const familyId = useAppSelector(selectFamilyId);
  const { presets, isLoading } = useAppSelector((state) => state.titlePresets);

  const [newName, setNewName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    if (familyId) dispatch(fetchTitlePresets(familyId));
  }, [dispatch, familyId]);

  const handleAdd = async () => {
    if (!familyId || !userId) return;
    const name = newName.trim();
    if (!name) {
      setNameError(t('titlePresets.nameRequired'));
      return;
    }
    if (name.length > 40) {
      setNameError(t('titlePresets.nameMax'));
      return;
    }
    if (presets.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      setNameError(t('titlePresets.exists'));
      return;
    }
    setNameError(null);
    await dispatch(createTitlePreset({ familyId, byUid: userId, name }));
    setNewName('');
  };

  const handleDelete = (preset: TitlePreset) => {
    if (!familyId) return;
    confirmDestructive(
      t('titlePresets.deleteTitle'),
      t('titlePresets.deleteMsg', { name: preset.name }),
      () => dispatch(deleteTitlePresetThunk({ familyId, preset })),
      t('common.delete'),
    );
  };

  if (isLoading && presets.length === 0) {
    return <LoadingIndicator message={t('titlePresets.loading')} />;
  }

  return (
    <ResponsiveContainer style={styles.container}>
      <FlatList
        data={presets}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Text style={styles.intro}>
            {t('titlePresets.intro')}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.rowMain}>
              <Text style={styles.name}>{item.name}</Text>
              <View style={[styles.badge, item.source === 'auto' && styles.badgeAuto]}>
                <Text
                  style={[styles.badgeText, item.source === 'auto' && styles.badgeTextAuto]}
                >
                  {t(sourceBadgeKey[item.source ?? 'user'])}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => handleDelete(item)}
              style={({ hovered }: { hovered?: boolean }) => [
                styles.deleteBtn,
                hovered && styles.deleteBtnHover,
              ]}
              accessibilityLabel={t('titlePresets.deleteTitle')}
              accessibilityRole="button"
            >
              <Text style={styles.deleteText}>×</Text>
            </Pressable>
          </View>
        )}
        ListFooterComponent={
          <View style={styles.addSection}>
            <Text style={styles.addTitle}>{t('titlePresets.addPreset')}</Text>
            <TextInput
              label={t('titlePresets.title')}
              value={newName}
              onChangeText={setNewName}
              error={nameError}
              maxLength={40}
              placeholder={t('titlePresets.titlePlaceholder')}
              returnKeyType="done"
              onSubmitEditing={handleAdd}
            />
            <Button title={t('titlePresets.addPresetBtn')} onPress={handleAdd} disabled={!newName.trim()} fullWidth />
          </View>
        }
      />
    </ResponsiveContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, gap: spacing.xs },
  intro: { ...typography.body2, color: colors.textSecondary, marginBottom: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { ...typography.subtitle1, color: colors.text },
  badge: {
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  badgeAuto: { backgroundColor: colors.primarySoft },
  badgeText: { ...typography.caption, color: colors.textMuted, fontWeight: '600' },
  badgeTextAuto: { color: colors.primary },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtnHover: { backgroundColor: colors.surfaceVariant },
  deleteText: { fontSize: 22, fontWeight: '500', color: colors.textMuted },
  addSection: {
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  addTitle: { ...typography.subtitle1, color: colors.text, marginBottom: spacing.md },
});
