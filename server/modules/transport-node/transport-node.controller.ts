import { Controller, Get, Post, Param, Body, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { NeedLogin, CanRole } from '@lark-apaas/fullstack-nestjs-core';
import { TransportNodeService } from './transport-node.service';
import type {
  NodeOverviewResp,
  PendingCargoListResp,
  PendingCargoListParams,
  SubmitCheckReq,
  SubmitCheckResp,
} from '@shared/api.interface';

@Controller('api/nodes')
export class TransportNodeController {
  constructor(private readonly transportNodeService: TransportNodeService) {}

  @Get(':id/overview')
  async getNodeOverview(
    @Param('id') id: string
  ): Promise<NodeOverviewResp | null> {
    return this.transportNodeService.getNodeOverview(id);
  }

  @Get(':id/cargo-items/pending')
  async getPendingCargoList(
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ): Promise<PendingCargoListResp> {
    const params: PendingCargoListParams = {
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 20,
    };
    return this.transportNodeService.getPendingCargoList(id, params);
  }

  @CanRole(['admin', 'operator'])
  @NeedLogin()
  @Post('cargo-items/:id/check')
  async submitCheck(
    @Param('id') id: string,
    @Body() body: SubmitCheckReq,
    @Req() req: Request
  ): Promise<SubmitCheckResp> {
    const { userId } = req.userContext;
    return this.transportNodeService.submitCheck(id, body, userId);
  }
}
