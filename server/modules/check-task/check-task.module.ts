import { Module } from '@nestjs/common';
import { CheckTaskController } from './check-task.controller';
import { CheckTaskService } from './check-task.service';

@Module({
  controllers: [CheckTaskController],
  providers: [CheckTaskService],
})
export class CheckTaskModule {}
