import type { MemberRole } from '@parenting-tools/domain';

export type RootStackParamList = {
  ProfileSelector: undefined;
  ChildHome: {
    childId: string;
    childName: string;
    role: Extract<MemberRole, 'CHILD'>;
  };
  GuardianQuick: {
    guardianId: string;
    guardianName: string;
    role: Extract<MemberRole, 'GUARDIAN'>;
  };
};
