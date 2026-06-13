import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchLabels, createLabel, deleteLabel } from '../../store/slices/labelSlice';
import TextInput from '../../components/common/TextInput';
import Button from '../../components/common/Button';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import { confirmDestructive } from '../../utils/confirm';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

const LABEL_COLORS = [
  '#E53935', '#D81B60', '#8E24AA', '#5E35B1',
  '#3949AB', '#1E88E5', '#00ACC1', '#00897B',
  '#43A047', '#7CB342', '#FFB300', '#FB8C00',
];

export default function LabelsScreen() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.uid);
  const { labels, isLoading } = useAppSelector((state) => state.labels);

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(LABEL_COLORS[0]);
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    if (userId) dispatch(fetchLabels(userId));
  }, [userId]);

  const handleCreate = () => {
    if (!newName.trim()) {
      setNameError(t('labels.nameRequired'));
      return;
    }
    setNameError(null);
    if (!userId) return;
    dispatch(createLabel({ userId, name: newName.trim(), color: newColor }));
    setNewName('');
  };

  const handleDelete = (labelId: string, labelName: string) => {
    confirmDestructive(
      t('labels.deleteTitle'),
      t('labels.deleteMsg', { name: labelName }),
      () => dispatch(deleteLabel(labelId)),
      t('common.delete'),
    );
  };

  return (
    <ResponsiveContainer style={styles.container}>
      <FlatList
        data={labels}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>{t('labels.empty')}</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.labelRow}>
            <View style={[styles.colorDot, { backgroundColor: item.color }]} />
            <Text style={styles.labelName}>{item.name}</Text>
            <TouchableOpacity
              onPress={() => handleDelete(item.id, item.name)}
              style={styles.deleteBtn}
              accessibilityLabel={t('labels.deleteTitle')}
            >
              <Text style={styles.deleteText}>X</Text>
            </TouchableOpacity>
          </View>
        )}
        ListFooterComponent={
          <View style={styles.addSection}>
            <Text style={styles.addTitle}>{t('labels.addLabel')}</Text>

            <TextInput
              label={t('labels.labelName')}
              value={newName}
              onChangeText={setNewName}
              error={nameError}
              maxLength={30}
              returnKeyType="done"
              onSubmitEditing={handleCreate}
            />

            <Text style={styles.colorLabel}>{t('labels.color')}</Text>
            <View style={styles.colorGrid}>
              {LABEL_COLORS.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[styles.colorCircle, { backgroundColor: color }, newColor === color && styles.colorSelected]}
                  onPress={() => setNewColor(color)}
                  accessibilityLabel={`Color ${color}`}
                />
              ))}
            </View>

            <Button
              title={t('labels.createLabel')}
              onPress={handleCreate}
              loading={isLoading}
              disabled={isLoading}
              fullWidth
            />
          </View>
        }
      />
    </ResponsiveContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, paddingBottom: spacing.xxl },
  emptyText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginVertical: spacing.lg },
  labelRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 8, paddingHorizontal: spacing.md, paddingVertical: spacing.md, marginBottom: spacing.xs },
  colorDot: { width: 16, height: 16, borderRadius: 8 },
  labelName: { flex: 1, fontSize: 16, color: colors.text, marginLeft: spacing.md },
  deleteBtn: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  deleteText: { fontSize: 14, fontWeight: '700', color: colors.error },
  addSection: { marginTop: spacing.xl, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.lg },
  addTitle: { fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: spacing.md },
  colorLabel: { fontSize: 12, fontWeight: '500', color: colors.textSecondary, marginBottom: spacing.sm },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.lg },
  colorCircle: { width: 36, height: 36, borderRadius: 18, margin: spacing.xs },
  colorSelected: { borderWidth: 3, borderColor: colors.text },
});
