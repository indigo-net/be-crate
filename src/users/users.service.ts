import { Injectable } from '@nestjs/common';
import { User } from 'generated/prisma/client';
import { UserRole } from 'generated/prisma/enums';
import { PrismaService } from 'src/common/prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(
    data: Omit<User, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<User> {
    return await this.prisma.user.create({ data });
  }

  async findById(id: string): Promise<User | null> {
    return await this.prisma.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return await this.prisma.user.findUnique({ where: { email } });
  }

  async findByProvider(
    provider: string,
    providerId: string,
  ): Promise<User | null> {
    return await this.prisma.user.findFirst({
      where: { provider, providerId },
    });
  }

  async updateRefreshToken(
    userId: string,
    refreshToken: string | null,
  ): Promise<User> {
    return await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken },
    });
  }

  async findAll(role?: UserRole): Promise<User[]> {
    if (!!role) {
      return await this.prisma.user.findMany({
        where: { role },
      });
    }
    return await this.prisma.user.findMany();
  }

  async promoteToEvaluator(
    userId: string,
    tx?: { user: { updateMany: typeof this.prisma.user.updateMany } },
  ): Promise<void> {
    const client = tx || this.prisma;
    await client.user.updateMany({
      where: { id: userId, role: { not: 'EVALUATOR' } },
      data: { role: 'EVALUATOR' },
    });
  }
}
