import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from 'src/common/decorators/public.decorator';
import { InvitationsService } from './invitations.service';

@ApiTags('Public - Invitations')
@Controller('public/invitations')
export class PublicInvitationsController {
  constructor(private invitationsService: InvitationsService) {}

  @ApiOperation({ summary: '초대 정보 조회 (토큰 기반, 인증 불필요)' })
  @Public()
  @Get(':inviteToken')
  async findByToken(@Param('inviteToken') inviteToken: string) {
    return this.invitationsService.findByToken(inviteToken);
  }
}
