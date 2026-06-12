export type AuthProvider = 'password' | 'google';

export interface User {
  id: string;
  familyId: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  authProvider: AuthProvider;
  createdAt: string;
  joinedFamilyAt: string;
}
