import { serverTimestamp } from 'firebase/firestore';

export function withAuthorship<T extends object>(data: T, uid: string) {
  return {
    ...data,
    createdBy: uid,
    updatedBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export function withUpdate<T extends object>(data: T, uid: string) {
  return {
    ...data,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
}
