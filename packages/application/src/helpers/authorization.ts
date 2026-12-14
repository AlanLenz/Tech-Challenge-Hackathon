import {
  type FamilyMember,
  type MemberRole,
  type UnitOfWorkRepositories,
  UnauthorizedActorError,
} from '@parenting-tools/domain';

export async function requireFamilyMember(
  repos: UnitOfWorkRepositories,
  familyId: string,
  uid: string,
  allowedRoles?: readonly MemberRole[],
): Promise<FamilyMember> {
  const member = await repos.families.getMember(familyId, uid);
  if (!member) {
    throw new UnauthorizedActorError(`User ${uid} does not belong to family ${familyId}.`);
  }
  if (allowedRoles && !allowedRoles.includes(member.role)) {
    throw new UnauthorizedActorError(`Role ${member.role} is not authorized for this operation.`);
  }
  return member;
}
