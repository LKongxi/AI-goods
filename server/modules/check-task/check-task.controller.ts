import {
  Controller,
  Get,
  Query,
  Param,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { CheckTaskService } from './check-task.service';
import type {
  CheckTaskListResp,
  CheckTaskCargoListResp,
} from '@shared/api.interface';

@Controller('api/check-tasks')
export class CheckTaskController {
  constructor(private readonly checkTaskService: CheckTaskService) {}

  @Get()
  async getCheckTaskList(
    @Query('batchId') batchId?: string,
    @Query('status') status?: 'pending' | 'completed',
    @Query('keyword') keyword?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize?: number
  ): Promise<CheckTaskListResp> {
    return this.checkTaskService.getCheckTaskList({
      batchId,
      status,
      keyword,
      page,
      pageSize,
    });
  }

  @Get(':taskId/cargo-items')
  async getCheckTaskCargoItems(
    @Param('taskId') taskId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize?: number
  ): Promise<CheckTaskCargoListResp> {
    return this.checkTaskService.getCheckTaskCargoItems(taskId, page, pageSize);
  }
}
