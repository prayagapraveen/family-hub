export enum Relationship {
  SELF = 'self',
  SPOUSE = 'spouse',
  CHILD = 'child',
  PARENT = 'parent',
  OTHER = 'other',
}

export interface Family {
  familyId: string;
  name: string;
  createdAt: string;
  createdBy: string;
}

export interface Member {
  id: string;
  familyId: string;
  uid: string | null;
  name: string;
  relationship: Relationship | string;
  email: string | null;
  emoji?: string;
  avatarColor: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export type FamilyMember = Member;

export interface Invitation {
  id: string;
  familyId: string;
  code: string;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  consumedAt: string | null;
  consumedBy: string | null;
}
