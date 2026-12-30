import type { ChildProfile, FamilyMember } from '@parenting-tools/domain';
import { DEMO_PROFILES } from '@/demo/demo-family';

const firstName = (fullName: string) => fullName.trim().split(/\s+/)[0] || fullName;

/** First names for child ids and for the uids recorded as authors. */
export function familyNames(
  members: readonly FamilyMember[],
  childrenProfiles: readonly ChildProfile[],
) {
  return {
    child: (childId: string) => {
      const found = childrenProfiles.find((child) => child.id === childId);
      return found ? firstName(found.name) : childId;
    },
    person: (uid: string | undefined) => {
      const demo = DEMO_PROFILES.find((item) => item.uid === uid);
      if (demo) return demo.name;
      const member = members.find((item) => item.uid === uid);
      if (member) return member.displayName;
      const child = childrenProfiles.find((item) => item.authUid === uid);
      return child ? firstName(child.name) : 'Alguém da família';
    },
  };
}

export type FamilyNames = ReturnType<typeof familyNames>;
