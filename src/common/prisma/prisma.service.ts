import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from 'generated/prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  // 앱 시작 시 호출됨
  async onModuleInit() {
    // DB 연결
    await this.$connect();
  }

  // 앱 종료 시 호출됨
  async onModuleDestroy() {
    // DB 해제
    await this.$disconnect();
  }
}