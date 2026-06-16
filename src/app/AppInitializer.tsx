import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loadPreferences } from '../store/slices/settingsSlice';
import { fetchTitlePresets, seedTitlePresets } from '../store/slices/titlePresetsSlice';
import {
  setFamily,
  setMembers,
  setInvitations,
  resetFamily,
} from '../store/slices/familySlice';
import { setUserDoc, loadUserDoc, setPendingJoinCode } from '../store/slices/authSlice';
import { setShoppingItems, setShoppingPresets, resetShopping } from '../store/slices/shoppingSlice';
import { setShops, resetShops } from '../store/slices/shopsSlice';
import { setBills, resetBills } from '../store/slices/billSlice';
import {
  setChores,
  setChoreCompletions,
  setRewards,
  setRewardRedemptions,
  resetChores,
} from '../store/slices/choreSlice';
import { choreService } from '../services/firebase/choreService';
import { choreCompletionService } from '../services/firebase/choreCompletionService';
import { rewardService } from '../services/firebase/rewardService';
import { setPickups, resetPickups } from '../store/slices/pickupSlice';
import { pickupService } from '../services/firebase/pickupService';
import { setWishes, resetWishes } from '../store/slices/wishSlice';
import { wishService } from '../services/firebase/wishService';
import {
  setHealthEntries,
  setHealthMeta,
  setSteps,
  setSharedHealth,
  resetHealthOwn,
  resetHealthFamily,
} from '../store/slices/healthSlice';
import { healthService } from '../services/firebase/healthService';
import { stepsService } from '../services/firebase/stepsService';
import { sharedHealthService } from '../services/firebase/sharedHealthService';
import { familyService } from '../services/firebase/familyService';
import { memberService } from '../services/firebase/memberService';
import { invitationService } from '../services/firebase/invitationService';
import { userService } from '../services/firebase/userService';
import { shoppingService } from '../services/firebase/shoppingService';
import { shopsService } from '../services/firebase/shopsService';
import { shoppingPresetsService } from '../services/firebase/shoppingPresetsService';
import { billService } from '../services/firebase/billService';
import { parseJoinUrl } from '../utils/joinUrl';
import * as Localization from 'expo-localization';
import { resolveInitialLanguage, setLanguage } from '../i18n';

export function AppInitializer() {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.uid);
  const familyId = useAppSelector((state) => state.auth.userDoc?.familyId ?? null);
  const language = useAppSelector((state) => state.settings.language);

  // Apply the UI language: saved preference → device locale → English.
  useEffect(() => {
    const deviceTag = Localization.getLocales?.()[0]?.languageCode ?? null;
    setLanguage(resolveInitialLanguage(language, deviceTag));
  }, [language]);

  // Listen for auth state changes
  useAuth();

  // Set up notification handler and registration
  useNotifications();

  // Load persisted settings
  useEffect(() => {
    dispatch(loadPreferences());
  }, [dispatch]);

  // Capture a join code from the current URL (web only) so the JoinFamilyScreen
  // can pre-fill it. Works for both signed-out (auth → onboarding → join) and
  // signed-in-needs-onboarding flows. The pending code is consumed on read.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (typeof window === 'undefined') return;
    if (!window.location?.pathname?.startsWith('/join')) return;
    const parsed = parseJoinUrl(window.location.href);
    if (parsed.code) {
      dispatch(setPendingJoinCode(parsed.code));
    }
  }, [dispatch]);

  // Subscribe to the users/{uid} doc whenever the auth user changes.
  // This drives onboarding-vs-main routing in MainNavigator.
  useEffect(() => {
    if (!userId) {
      dispatch(setUserDoc(null));
      dispatch(resetFamily());
      dispatch(resetHealthOwn());
      return;
    }
    dispatch(loadUserDoc(userId));
    const unsub = userService.subscribeUserDoc(userId, (user) => {
      dispatch(setUserDoc(user));
    });
    // Own private health metrics + profile/sharing prefs (owner-scoped).
    const unsubHealth = healthService.subscribeEntries(userId, (rows) => dispatch(setHealthEntries(rows)));
    const unsubHealthMeta = healthService.subscribeMeta(userId, (meta) => dispatch(setHealthMeta(meta)));
    return () => {
      unsub();
      unsubHealth();
      unsubHealthMeta();
    };
  }, [dispatch, userId]);

  // Once we know the family, subscribe to family doc + members + invitations
  // and fetch/seed title presets.
  useEffect(() => {
    if (!familyId) {
      dispatch(setFamily(null));
      dispatch(setMembers([]));
      dispatch(setInvitations([]));
      dispatch(resetShopping());
      dispatch(resetShops());
      dispatch(resetBills());
      dispatch(resetChores());
      dispatch(resetPickups());
      dispatch(resetWishes());
      dispatch(resetHealthFamily());
      return;
    }

    const unsubFamily = familyService.subscribeFamily(familyId, (family) => {
      dispatch(setFamily(family));
    });
    const unsubMembers = memberService.subscribeMembers(familyId, (members) => {
      dispatch(setMembers(members));
    });
    const unsubInvitations = invitationService.subscribeActiveInvitations(familyId, (invs) => {
      dispatch(setInvitations(invs));
    });

    dispatch(fetchTitlePresets(familyId)).then(() => {
      dispatch(seedTitlePresets(familyId));
    });

    // Shopping list: shops, items, and item presets are all family-scoped and
    // live-updated. Seeding default shops and archiving stale items happen
    // lazily when the Shopping screen mounts (see ShoppingScreen).
    const unsubShops = shopsService.subscribeShops(familyId, (shops) => {
      dispatch(setShops(shops));
    });
    const unsubItems = shoppingService.subscribeItems(familyId, (items) => {
      dispatch(setShoppingItems(items));
    });
    const unsubPresets = shoppingPresetsService.subscribePresets(familyId, (presets) => {
      dispatch(setShoppingPresets(presets));
    });
    const unsubBills = billService.subscribeBills(familyId, (bills) => {
      dispatch(setBills(bills));
    });

    // Chore board + gamification feeds.
    const unsubChores = choreService.subscribeChores(familyId, (chores) => {
      dispatch(setChores(chores));
    });
    const unsubCompletions = choreCompletionService.subscribeCompletions(familyId, (rows) => {
      dispatch(setChoreCompletions(rows));
    });
    const unsubRewards = rewardService.subscribeRewards(familyId, (rows) => {
      dispatch(setRewards(rows));
    });
    const unsubRedemptions = rewardService.subscribeRedemptions(familyId, (rows) => {
      dispatch(setRewardRedemptions(rows));
    });
    const unsubPickups = pickupService.subscribePickups(familyId, (rows) => {
      dispatch(setPickups(rows));
    });
    const unsubWishes = wishService.subscribeWishes(familyId, (rows) => {
      dispatch(setWishes(rows));
    });
    const unsubSteps = stepsService.subscribeSteps(familyId, (rows) => dispatch(setSteps(rows)));
    const unsubSharedHealth = sharedHealthService.subscribeFamily(familyId, (rows) => dispatch(setSharedHealth(rows)));

    return () => {
      unsubFamily();
      unsubMembers();
      unsubInvitations();
      unsubShops();
      unsubItems();
      unsubPresets();
      unsubBills();
      unsubChores();
      unsubCompletions();
      unsubRewards();
      unsubRedemptions();
      unsubPickups();
      unsubWishes();
      unsubSteps();
      unsubSharedHealth();
    };
  }, [dispatch, familyId]);

  return null;
}
