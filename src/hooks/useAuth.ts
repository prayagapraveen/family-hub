import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setUser } from '../store/slices/authSlice';
import { authService } from '../services/firebase/authService';

export function useAuth() {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, isLoading, error } = useAppSelector((state) => state.auth);

  useEffect(() => {
    const unsubscribe = authService.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser) {
        // authProvider here is a best-guess default; AppInitializer will refresh
        // it from the persisted users/{uid} doc as soon as it loads.
        const providerId = firebaseUser.providerData[0]?.providerId;
        const provider = providerId === 'google.com' ? 'google' : 'password';
        dispatch(
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName:
              firebaseUser.displayName ||
              (firebaseUser.email || '').split('@')[0] ||
              '',
            photoURL: firebaseUser.photoURL ?? null,
            authProvider: provider,
          }),
        );
      } else {
        dispatch(setUser(null));
      }
    });
    return unsubscribe;
  }, [dispatch]);

  return { user, isAuthenticated, isLoading, error };
}
