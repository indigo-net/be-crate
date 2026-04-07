import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UserRole } from 'generated/prisma/enums';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @ApiOperation({ summary: '내 정보 조회' })
  @Get('me')
  async getMe(@CurrentUser() user: Record<string, any>) {
    const { refreshToken, ...rest } = user;
    return rest;
  }

  @ApiOperation({ summary: '사용자 목록 조회 (역할별 필터)' })
  @Get()
  async getUsersByRole(@Query('role') role?: UserRole) {
    const founds = await this.usersService.findAll(role);

    return founds.map((user) => {
      const { refreshToken, ...rest } = user;
      return rest;
    });
  }
}
