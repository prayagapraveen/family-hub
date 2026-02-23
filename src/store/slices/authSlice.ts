import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { authService } from '../../services/firebase/authService';

interface AuthUser { uid: string; email: string; displayName: string }
interface AuthState { user: AuthUser | null; isAuthenticated: boolean; isLoading: boolean; error: string | null }

const initialState: AuthState = { user: null, isAuthenticated: false, isLoading: false, error: null };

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

export const signOut = createAsyncThunk('auth/signOut', async (_, { rejectWithValue }) => {
  try {
    await authService.signOut();
  } catch (error: any) { return rejectWithValue(error.message); }
});

export const resetPassword = createAsyncThunk('auth/resetPassword', async (email: string, { rejectWithValue }) => {
  const result = await authService.resetPassword(email);
  if (!result.success) return rejectWithValue(result.error || 'Password reset failed');
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<AuthUser | null>) => {
      state.user = action.payload;
      state.isAuthenticated = action.payload !== null;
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
      .addCase(signOut.fulfilled, (state) => { state.user = null; state.isAuthenticated = false; state.isLoading = false; })
      .addCase(resetPassword.pending, (state) => { state.isLoading = true; })
      .addCase(resetPassword.fulfilled, (state) => { state.isLoading = false; })
      .addCase(resetPassword.rejected, (state, action) => { state.isLoading = false; state.error = action.payload as string; });
  },
});

export const { setUser, clearError } = authSlice.actions;
export default authSlice.reducer;
