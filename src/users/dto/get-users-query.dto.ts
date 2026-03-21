import { UserRole } from 'generated/prisma/enums';
import { IsEnum, IsOptional } from 'class-validator';

export class GetUsersQueryDto {
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
