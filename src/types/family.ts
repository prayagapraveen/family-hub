export enum Relationship {
  SPOUSE = 'spouse',
  CHILD = 'child',
  PARENT = 'parent',
  OTHER = 'other',
}

export interface FamilyMember {
  id: string;
  userId: string;
  name: string;
  relationship: Relationship;
  email?: string;
  phone?: string;
  avatarColor: string;
  emoji?: string;
  createdAt: string;
  updatedAt: string;
}
