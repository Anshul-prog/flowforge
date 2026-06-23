import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { OrgsService } from './orgs.service';
import { CurrentUser, type AuthUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CreateOrgSchema,
  InviteMemberSchema,
  type CreateOrgDto,
  type InviteMemberDto,
} from './orgs.dto';

@Controller('orgs')
export class OrgsController {
  constructor(private readonly orgs: OrgsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CreateOrgSchema)) dto: CreateOrgDto,
  ) {
    return this.orgs.create(user.userId, dto.name);
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.orgs.listForUser(user.userId);
  }

  @Get(':id/members')
  members(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.orgs.listMembers(id, user.userId);
  }

  @Post(':id/invite')
  invite(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(InviteMemberSchema)) dto: InviteMemberDto,
  ) {
    return this.orgs.invite(id, user.userId, dto.email, dto.role);
  }
}
