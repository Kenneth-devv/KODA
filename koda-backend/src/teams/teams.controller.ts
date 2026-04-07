import {
  Body,
  Controller,
  Delete,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { AddTeamMemberDto } from './dto/add-team-member.dto';
import { CreateTeamDto } from './dto/create-team.dto';
import { TeamsService } from './teams.service';

@Controller('teams')
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  @Post()
  createTeam(
    @Body() body: CreateTeamDto,
    @Headers('x-user-id') actorId: string,
    @Headers('x-user-role') actorRole: string,
  ) {
    return this.teamsService.createTeam(body, { actorId, actorRole });
  }

  @Post(':id/members')
  addTeamMember(
    @Param('id') id: string,
    @Body() body: AddTeamMemberDto,
    @Headers('x-user-id') actorId: string,
    @Headers('x-user-role') actorRole: string,
  ) {
    return this.teamsService.addMember(id, body, { actorId, actorRole });
  }

  @Delete(':id/members/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeTeamMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Headers('x-user-id') actorId: string,
    @Headers('x-user-role') actorRole: string,
  ): void {
    this.teamsService.removeMember(id, userId, { actorId, actorRole });
  }
}
