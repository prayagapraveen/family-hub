import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Linking } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { CalendarStackParamList } from '../../navigation/types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFamilyId, selectMemberNameMap } from '../../store/slices/familySlice';
import { selectPickups, setPickupStatus, deletePickup } from '../../store/slices/pickupSlice';
import { navUrl, locationLabel } from '../../utils/mapLink';
import { ResponsiveContainer } from '../../components/ResponsiveContainer';
import Button from '../../components/common/Button';
import LoadingIndicator from '../../components/LoadingIndicator';
import { confirmDestructive } from '../../utils/confirm';
import { format, parseISO } from 'date-fns';
import { getDateFnsLocale } from '../../i18n/dateLocale';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type Nav = NativeStackNavigationProp<CalendarStackParamList, 'PickupDetail'>;
type Rt = RouteProp<CalendarStackParamList, 'PickupDetail'>;

export default function PickupDetailScreen() {
  const { t } = useTranslation();
  const locale = getDateFnsLocale();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Rt>();
  const dispatch = useAppDispatch();
  const familyId = useAppSelector(selectFamilyId);
  const currentUid = useAppSelector((s) => s.auth.user?.uid);
  const nameMap = useAppSelector(selectMemberNameMap);
  const pickups = useAppSelector(selectPickups);
  const pickup = useMemo(() => pickups.find((p) => p.id === route.params.pickupId), [pickups, route.params.pickupId]);

  if (!pickup) return <LoadingIndicator message={t('common.loading')} />;

  const dateLabel = (() => {
    try {
      return format(parseISO(pickup.date), 'EEEE, d MMM yyyy', { locale });
    } catch {
      return pickup.date;
    }
  })();

  const subject = pickup.subjectMemberId
    ? nameMap[pickup.subjectMemberId]
    : pickup.subjectText || null;
  const url = navUrl(pickup.location);

  const openMaps = () => {
    if (url) Linking.openURL(url).catch(() => undefined);
  };

  const markDone = () => {
    if (familyId && currentUid) dispatch(setPickupStatus({ familyId, pickupId: pickup.id, status: 'done', byUid: currentUid }));
  };

  const remove = () =>
    confirmDestructive(t('pickups.deleteTitle'), t('pickups.deleteMsg', { name: pickup.name }), () => {
      if (familyId) dispatch(deletePickup({ familyId, pickupId: pickup.id }));
      navigation.goBack();
    }, t('common.delete'));

  const Field = ({ label, value }: { label: string; value: string }) => (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );

  return (
    <ResponsiveContainer style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{pickup.name}</Text>
        <Text style={styles.dirBadge}>{t(`pickups.dir_${pickup.direction}`)} · {t(`pickups.status_${pickup.status}`)}</Text>

        <Field label={t('pickups.when')} value={`${dateLabel}${pickup.time ? ` · ${pickup.time}` : ''}`} />
        <Field label={t('pickups.who')} value={nameMap[pickup.assigneeMemberId] ?? t('calendar.unknownMember')} />
        {subject ? <Field label={t('pickups.subject')} value={subject} /> : null}

        {/* Where — tappable to navigate */}
        {pickup.location ? (
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{t('pickups.where')}</Text>
            <Pressable onPress={openMaps} disabled={!url} accessibilityRole="button">
              <Text style={[styles.fieldValue, url && styles.linkValue]}>
                📍 {locationLabel(pickup.location)}{url ? `  ↗` : ''}
              </Text>
              {pickup.location.address && pickup.location.address !== locationLabel(pickup.location) ? (
                <Text style={styles.address}>{pickup.location.address}</Text>
              ) : null}
            </Pressable>
            {url ? <Text style={styles.navHint}>{t('pickups.tapToNavigate')}</Text> : null}
          </View>
        ) : null}

        {pickup.notes ? <Field label={t('event.notes')} value={pickup.notes} /> : null}
        {pickup.reminderMinutes != null ? (
          <Field label={t('pickups.reminder')} value={t('pickups.reminderMin', { count: pickup.reminderMinutes })} />
        ) : null}

        <View style={styles.actions}>
          {pickup.status !== 'done' ? (
            <Button title={t('pickups.markDone')} onPress={markDone} fullWidth />
          ) : null}
          <View style={styles.spacer} />
          <Button title={t('common.edit')} variant="outline" onPress={() => navigation.navigate('AddEditPickup', { pickupId: pickup.id })} fullWidth />
          <View style={styles.spacer} />
          <Button title={t('common.delete')} variant="text" onPress={remove} fullWidth />
        </View>
      </ScrollView>
    </ResponsiveContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  title: { ...typography.h1, color: colors.text },
  dirBadge: { ...typography.subtitle2, color: colors.primary, marginTop: spacing.xs, marginBottom: spacing.lg },
  field: { marginBottom: spacing.lg },
  fieldLabel: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs, textTransform: 'uppercase' },
  fieldValue: { ...typography.body1, color: colors.text },
  linkValue: { color: colors.primary, fontWeight: '600' },
  address: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  navHint: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  actions: { marginTop: spacing.md },
  spacer: { height: spacing.sm },
});
