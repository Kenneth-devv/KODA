export type TeamMemberRole = 'member' | 'lead';

export interface AddTeamMemberDto {
  userId: string;
  userBatchId: string;
  role?: TeamMemberRole;
}
