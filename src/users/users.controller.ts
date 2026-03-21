import { Controller, Get, Query } from '@nestjs/common';
import { UsersService } from './users.service';
import { UserRole } from 'generated/prisma/enums';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  async getMe(@CurrentUser() user: Record<string, any>) {
    const { refreshToken, ...rest } = user;
    return rest;
  }

  @Get()
  async getUsersByRole(@Query('role') role?: UserRole) {
    const founds = await this.usersService.findAll(role);

    return founds.map((user) => {
      const { refreshToken, ...rest } = user;
      return rest;
    });
  }
}
