import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AddTeamMemberDto, TeamMemberRole } from './dto/add-team-member.dto';
import { CreateTeamDto } from './dto/create-team.dto';

type ActorRole = 'admin' | 'team_lead' | 'intern';

interface ActorContext {
  actorId: string;
  actorRole: string;
}

interface Team {
  id: string;
  name: string;
  batchId: string;
  description?: string;
  createdBy: string;
  createdAt: string;
}

interface TeamMember {
  teamId: string;
  userId: string;
  role: TeamMemberRole;
  joinedAt: string;
}

@Injectable()
export class TeamsService {
  private readonly teams = new Map<string, Team>();
  private readonly members = new Map<string, TeamMember[]>();

  createTeam(dto: CreateTeamDto, actor: ActorContext): Team {
    this.assertActor(actor);
    this.assertCreateRole(actor.actorRole);
    this.assertRequired(dto.name, 'name');
    this.assertRequired(dto.batchId, 'batchId');
    this.assertUuid(dto.batchId, 'batchId');

    const trimmedName = dto.name.trim();
    if (trimmedName.length < 3 || trimmedName.length > 100) {
      throw new BadRequestException('name must be between 3 and 100 characters');
    }

    const duplicateName = [...this.teams.values()].find(
      (team) =>
        team.batchId === dto.batchId &&
        team.name.toLowerCase() === trimmedName.toLowerCase(),
    );

    if (duplicateName) {
      throw new ConflictException('team name already exists in this batch');
    }

    const team: Team = {
      id: randomUUID(),
      name: trimmedName,
      batchId: dto.batchId,
      description: dto.description?.trim(),
      createdBy: actor.actorId,
      createdAt: new Date().toISOString(),
    };

    this.teams.set(team.id, team);
    this.members.set(team.id, [
      {
        teamId: team.id,
        userId: actor.actorId,
        role: 'lead',
        joinedAt: new Date().toISOString(),
      },
    ]);

    return team;
  }

  addMember(teamId: string, dto: AddTeamMemberDto, actor: ActorContext): TeamMember {
    this.assertActor(actor);
    this.assertManageRole(actor.actorRole);
    this.assertUuid(teamId, 'teamId');
    this.assertRequired(dto.userId, 'userId');
    this.assertRequired(dto.userBatchId, 'userBatchId');
    this.assertUuid(dto.userId, 'userId');
    this.assertUuid(dto.userBatchId, 'userBatchId');

    const team = this.teams.get(teamId);
    if (!team) {
      throw new NotFoundException('team not found');
    }
    
    if (dto.userBatchId !== team.batchId) {
      throw new ConflictException('user cannot join teams outside their batch');
    }

    const teamMembers = this.members.get(teamId) ?? [];
    const exists = teamMembers.some((member) => member.userId === dto.userId);

    if (exists) {
      throw new ConflictException('user is already a team member');
    }

    const newMember: TeamMember = {
      teamId,
      userId: dto.userId,
      role: dto.role ?? 'member',
      joinedAt: new Date().toISOString(),
    };

    teamMembers.push(newMember);
    this.members.set(teamId, teamMembers);

    return newMember;
  }

  removeMember(teamId: string, userId: string, actor: ActorContext): void {
    this.assertActor(actor);
    this.assertManageRole(actor.actorRole);
    this.assertUuid(teamId, 'teamId');
    this.assertUuid(userId, 'userId');

    const team = this.teams.get(teamId);
    if (!team) {
      throw new NotFoundException('team not found');
    }

    const teamMembers = this.members.get(teamId) ?? [];
    const memberIndex = teamMembers.findIndex((member) => member.userId === userId);

    if (memberIndex === -1) {
      throw new NotFoundException('membership not found');
    }

    teamMembers.splice(memberIndex, 1);
    this.members.set(teamId, teamMembers);
  }

  private assertCreateRole(role: string): void {
    if (role !== 'admin' && role !== 'team_lead') {
      throw new ForbiddenException('only admin or team_lead can create teams');
    }
  }

  private assertManageRole(role: string): void {
    if (role !== 'admin' && role !== 'team_lead') {
      throw new ForbiddenException('only admin or team_lead can manage members');
    }
  }

  private assertActor(actor: ActorContext): void {
    this.assertRequired(actor.actorId, 'x-user-id');
    this.assertRequired(actor.actorRole, 'x-user-role');
    this.assertUuid(actor.actorId, 'x-user-id');

    const allowedRoles: ActorRole[] = ['admin', 'team_lead', 'intern'];
    if (!allowedRoles.includes(actor.actorRole as ActorRole)) {
      throw new BadRequestException('x-user-role must be admin, team_lead, or intern');
    }
  }

  private assertRequired(value: string, fieldName: string): void {
    if (!value || !value.trim()) {
      throw new BadRequestException(`${fieldName} is required`);
    }
  }

  private assertUuid(value: string, fieldName: string): void {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(value)) {
      throw new BadRequestException(`${fieldName} must be a valid UUID`);
    }
  }
}
