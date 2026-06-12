import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { authService } from '../../services/firebase/authService';
import { userService } from '../../services/firebase/userService';

import type { AuthProvider, User } from '../../types/user';

interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  authProvider: AuthProvider;
}

type OnboardingStatus = 'unknown' | 'needs-onboarding' | 'in-family';

interface AuthState {
  user: AuthUser | null;
  userDoc: User | null;
  onboardingStatus: OnboardingStatus;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  pendingJoinCode: string | null;
}

const initialState: AuthState = {
  user: null,
  userDoc: null,
  onboardingStatus: 'unknown',
  isAuthenticated: false,
  isLoading: false,
  error: null,
  pendingJoinCode: null,
};

export const signUp = createAsyncThunk('auth/signUp', async ({ email, password, displayName }: { email: string; password: string; displayName: string }, { rejectWithValue }) => {
  const result = await authService.signUp(email, password, displayName);
  if (!result.success) return rejectWithValue(result.error || 'Sign up failed');
  return result.user as AuthUser;
});

export const signIn = createAsyncThunk('auth/signIn', async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
  const result = await authService.signIn(email, password);
  if (!result.success) return rejectWithValue(result.error || 'Sign in failed');
  return result.user as AuthUser;
});

export const signInWithGoogle = createAsyncThunk('auth/signInWithGoogle', async (_, { rejectWithValue }) => {
  const result = await authService.signInWithGoogle();
  if (!result.success) return rejectWithValue(result.error || 'Google sign-in failed');
  return result.user as AuthUser;
});

export const signOut = createAsyncThunk('auth/signOut', async (_, { rejectWithValue }) => {
  try {
    await authService.signOut();
  } catch (error: any) { return rejectWithValue(error.message); }
});

export const resetPassword = createAsyncThunk('auth/resetPassword', async (email: string, { rejectWithValue }) => {
  const result = await authService.resetPassword(email);
  if (!result.success) return rejectWithValue(result.error || 'Password reset failed');
});

/**
 * Loads the users/{uid} doc to determine whether the user has completed onboarding.
 * Called by AppInitializer whenever the auth user changes.
 */
export const loadUserDoc = createAsyncThunk('auth/loadUserDoc', async (uid: string, { rejectWithValue }) => {
  try {
    return await userService.getUserDoc(uid);
  } catch (error: any) {
    return rejectWithValue(error.message || 'Failed to load user doc');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<AuthUser | null>) => {
      state.user = action.payload;
      state.isAuthenticated = action.payload !== null;
      if (action.payload === null) {
        state.userDoc = null;
        state.onboardingStatus = 'unknown';
      }
    },
    setUserDoc: (state, action: PayloadAction<User | null>) => {
      state.userDoc = action.payload;
      state.onboardingStatus = action.payload && action.payload.familyId ? 'in-family' : 'needs-onboarding';
      // Refresh authProvider from the persisted doc when available.
      if (state.user && action.payload?.authProvider) {
        state.user.authProvider = action.payload.authProvider;
      }
    },
    setPendingJoinCode: (state, action: PayloadAction<string | null>) => {
      state.pendingJoinCode = action.payload;
    },
    clearError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(signUp.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(signUp.fulfilled, (state, action) => { state.isLoading = false; state.user = action.payload; state.isAuthenticated = true; })
      .addCase(signUp.rejected, (state, action) => { state.isLoading = false; state.error = action.payload as string; })
      .addCase(signIn.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(signIn.fulfilled, (state, action) => { state.isLoading = false; state.user = action.payload; state.isAuthenticated = true; })
      .addCase(signIn.rejected, (state, action) => { state.isLoading = false; state.error = action.payload as string; })
      .addCase(signInWithGoogle.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(signInWithGoogle.fulfilled, (state, action) => { state.isLoading = false; state.user = action.payload; state.isAuthenticated = true; })
      .addCase(signInWithGoogle.rejected, (state, action) => { state.isLoading = false; state.error = action.payload as string; })
      .addCase(signOut.fulfilled, (state) => {
        state.user = null;
        state.userDoc = null;
        state.onboardingStatus = 'unknown';
        state.isAuthenticated = false;
        state.isLoading = false;
      })
      .addCase(resetPassword.pending, (state) => { state.isLoading = true; })
      .addCase(resetPassword.fulfilled, (state) => { state.isLoading = false; })
      .addCase(resetPassword.rejected, (state, action) => { state.isLoading = false; state.error = action.payload as string; })
      .addCase(loadUserDoc.fulfilled, (state, action) => {
        state.userDoc = action.payload;
        state.onboardingStatus = action.payload && action.payload.familyId ? 'in-family' : 'needs-onboarding';
        if (state.user && action.payload?.authProvider) {
          state.user.authProvider = action.payload.authProvider;
        }
      });
  },
});

export const { setUser, setUserDoc, setPendingJoinCode, clearError } = authSlice.actions;
export default authSlice.reducer;
