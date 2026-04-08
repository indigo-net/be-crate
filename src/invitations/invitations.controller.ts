import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from 'src/common/decorators/roles.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { InvitationsService } from './invitations.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';

@ApiTags('Invitations')
@ApiBearerAuth()
@Controller()
export class InvitationsController {
  constructor(private invitationsService: InvitationsService) {}

  @ApiOperation({ summary: '초대 생성 (ADMIN)' })
  @Post('forms/:formId/invitations')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Param('formId') formId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateInvitationDto,
  ) {
    return this.invitationsService.create(formId, userId, dto);
  }

  @ApiOperation({ summary: '폼 초대 목록 조회 (ADMIN)' })
  @Get('forms/:formId/invitations')
  @Roles('ADMIN')
  async findAll(
    @Param('formId') formId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.invitationsService.findAllByFormId(formId, userId);
  }

  @ApiOperation({ summary: '초대 삭제 (ADMIN)' })
  @Delete('invitations/:invitationId')
  @Roles('ADMIN')
  async remove(@Param('invitationId') invitationId: string) {
    await this.invitationsService.remove(invitationId);
    return null;
  }

  @ApiOperation({ summary: '초대 수락 (로그인 필요)' })
  @Post('invitations/:inviteToken/accept')
  async accept(
    @Param('inviteToken') inviteToken: string,
    @CurrentUser('id') evaluatorId: string,
  ) {
    return this.invitationsService.accept(inviteToken, evaluatorId);
  }
}
