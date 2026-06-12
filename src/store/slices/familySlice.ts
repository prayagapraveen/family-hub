import { createSlice, createAsyncThunk, PayloadAction, createSelector } from '@reduxjs/toolkit';
import { familyService } from '../../services/firebase/familyService';
import { memberService } from '../../services/firebase/memberService';
import { userService } from '../../services/firebase/userService';
import { invitationService } from '../../services/firebase/invitationService';
import type { Family, Member, Invitation, Relationship } from '../../types/family';
import { Relationship as RelationshipEnum } from '../../types/family';

interface FamilyState {
  family: Family | null;
  members: Member[];
  invitations: Invitation[];
  isLoading: boolean;
  error: string | null;
}

const initialState: FamilyState = {
  family: null,
  members: [],
  invitations: [],
  isLoading: false,
  error: null,
};

export interface CreateNewFamilyArgs {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  authProvider: 'password' | 'google';
}

export const createNewFamily = createAsyncThunk(
  'family/createNew',
  async (args: CreateNewFamilyArgs, { rejectWithValue }) => {
    try {
      const familyId = await familyService.createFamily(args.uid, args.displayName);
      await memberService.addAccountHolderMember(familyId, {
        uid: args.uid,
        email: args.email,
        displayName: args.displayName,
        relationship: RelationshipEnum.SELF,
        avatarColor: '#4F46E5',
      });
      await userService.createUserDoc(args.uid, {
        familyId,
        email: args.email,
        displayName: args.displayName,
        photoURL: args.photoURL,
        authProvider: args.authProvider,
      });
      return familyId;
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to create family');
    }
  },
);

export interface JoinFamilyArgs {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  authProvider: 'password' | 'google';
  code: string;
}

export type JoinFamilyError = 'invalid' | 'expired' | 'consumed' | 'already-in-family' | 'unknown';

export const joinFamilyWithCode = createAsyncThunk(
  'family/joinWithCode',
  async (args: JoinFamilyArgs, { rejectWithValue }) => {
    try {
      const existing = await userService.getUserDoc(args.uid);
      if (existing && existing.familyId) {
        return rejectWithValue('already-in-family' as JoinFamilyError);
      }
      const invitation = await invitationService.findInvitationByCode(args.code);
      if (!invitation) return rejectWithValue('invalid' as JoinFamilyError);
      if (invitationService.isConsumed(invitation)) return rejectWithValue('consumed' as JoinFamilyError);
      if (invitationService.isExpired(invitation)) return rejectWithValue('expired' as JoinFamilyError);

      await memberService.addAccountHolderMember(invitation.familyId, {
        uid: args.uid,
        email: args.email,
        displayName: args.displayName,
        relationship: RelationshipEnum.SPOUSE,
        avatarColor: '#10B981',
      });
      await userService.createUserDoc(args.uid, {
        familyId: invitation.familyId,
        email: args.email,
        displayName: args.displayName,
        photoURL: args.photoURL,
        authProvider: args.authProvider,
      });
      await invitationService.consumeInvitation(invitation, args.uid);
      return invitation.familyId;
    } catch (error: any) {
      return rejectWithValue('unknown' as JoinFamilyError);
    }
  },
);

export const updateFamilyName = createAsyncThunk(
  'family/updateName',
  async (
    { familyId, name, byUid }: { familyId: string; name: string; byUid: string },
    { rejectWithValue },
  ) => {
    try {
      await familyService.updateFamilyName(familyId, name, byUid);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to update family name');
    }
  },
);

export const addTrackedMember = createAsyncThunk(
  'family/addTracked',
  async (
    {
      familyId,
      data,
      byUid,
    }: {
      familyId: string;
      data: { name: string; relationship: Relationship | string; emoji?: string; avatarColor: string };
      byUid: string;
    },
    { rejectWithValue },
  ) => {
    try {
      return await memberService.addTrackedMember(familyId, data, byUid);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to add member');
    }
  },
);

export const updateMember = createAsyncThunk(
  'family/updateMember',
  async (
    {
      familyId,
      memberId,
      data,
      byUid,
    }: {
      familyId: string;
      memberId: string;
      data: Partial<Pick<Member, 'name' | 'relationship' | 'emoji' | 'avatarColor'>>;
      byUid: string;
    },
    { rejectWithValue },
  ) => {
    try {
      await memberService.updateMember(familyId, memberId, data, byUid);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to update member');
    }
  },
);

export const removeMember = createAsyncThunk(
  'family/removeMember',
  async ({ familyId, memberId }: { familyId: string; memberId: string }, { rejectWithValue }) => {
    try {
      await memberService.removeMember(familyId, memberId);
      return memberId;
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to remove member');
    }
  },
);

export const generateInvitation = createAsyncThunk(
  'family/generateInvitation',
  async ({ familyId, byUid }: { familyId: string; byUid: string }, { rejectWithValue }) => {
    try {
      return await invitationService.generateInvitation(familyId, byUid);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to generate invitation');
    }
  },
);

export const cancelInvitation = createAsyncThunk(
  'family/cancelInvitation',
  async (
    { familyId, invitationId }: { familyId: string; invitationId: string },
    { rejectWithValue },
  ) => {
    try {
      await invitationService.deleteInvitation(familyId, invitationId);
      return invitationId;
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to cancel invitation');
    }
  },
);

export const leaveFamily = createAsyncThunk(
  'family/leave',
  async (
    { uid, familyId, memberId }: { uid: string; familyId: string; memberId: string },
    { rejectWithValue, getState },
  ) => {
    try {
      const state = getState() as { family: FamilyState };
      const accountHolders = state.family.members.filter((m) => m.uid != null);
      if (accountHolders.length <= 1) {
        return rejectWithValue('You are the only account-holder. Invite another adult before leaving.');
      }
      await memberService.removeMember(familyId, memberId);
      await userService.deleteUserDoc(uid);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Failed to leave family');
    }
  },
);

const familySlice = createSlice({
  name: 'family',
  initialState,
  reducers: {
    setFamily: (state, action: PayloadAction<Family | null>) => {
      state.family = action.payload;
    },
    setMembers: (state, action: PayloadAction<Member[]>) => {
      state.members = action.payload;
    },
    setInvitations: (state, action: PayloadAction<Invitation[]>) => {
      state.invitations = action.payload;
    },
    resetFamily: (state) => {
      state.family = null;
      state.members = [];
      state.invitations = [];
      state.error = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createNewFamily.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createNewFamily.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(createNewFamily.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(joinFamilyWithCode.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(joinFamilyWithCode.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(joinFamilyWithCode.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(removeMember.fulfilled, (state, action) => {
        state.members = state.members.filter((m) => m.id !== action.payload);
      })
      .addCase(cancelInvitation.fulfilled, (state, action) => {
        state.invitations = state.invitations.filter((i) => i.id !== action.payload);
      });
  },
});

export const { setFamily, setMembers, setInvitations, resetFamily, clearError } =
  familySlice.actions;
export default familySlice.reducer;

// Selectors

export const selectFamily = (state: { family: FamilyState }) => state.family.family;
export const selectFamilyId = (state: { family: FamilyState }) =>
  state.family.family?.familyId ?? null;
export const selectMembers = (state: { family: FamilyState }) => state.family.members;
export const selectInvitations = (state: { family: FamilyState }) => state.family.invitations;

export const selectMemberById = (state: { family: FamilyState }, id: string) =>
  state.family.members.find((m) => m.id === id);

export const selectMemberByUid = (state: { family: FamilyState }, uid: string) =>
  state.family.members.find((m) => m.uid === uid);

export const selectAccountHolderMembers = createSelector(
  [(state: { family: FamilyState }) => state.family.members],
  (members) => members.filter((m) => m.uid != null),
);

export const selectMemberNameMap = createSelector(
  [(state: { family: FamilyState }) => state.family.members],
  (members) => Object.fromEntries(members.map((m) => [m.id, m.name])),
);
