import { Module } from '@nestjs/common';
import { FormsController } from './forms.controller';
import { FormsService } from './forms.service';
import { QuestionsController } from './questions.controller';
import { QuestionsService } from './questions.service';

@Module({
  controllers: [FormsController, QuestionsController],
  providers: [FormsService, QuestionsService],
  exports: [FormsService],
})
export class FormsModule {}
