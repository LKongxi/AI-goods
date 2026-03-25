import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { NeedLogin, CanRole } from '@lark-apaas/fullstack-nestjs-core';
import { TransportBatchService } from './transport-batch.service';
import type {
  TransportBatchListResp,
  TransportBatchListParams,
  TransportBatchDetailResp,
  CreateTransportBatchReq,
  CreateTransportBatchResp,
  UpdateBatchStatusReq,
  UpdateBatchStatusResp,
  UpdateBatchInfoReq,
  UpdateBatchInfoResp,
  UpdateCargoItemReq,
  UpdateCargoItemResp,
  AddCargoItemReq,
  AddCargoItemResp,
  DeleteCargoItemResp,
  CheckRecordListResp,
  CheckRecordListParams,
  CargoItemListResp,
  CargoItemListParams,
  CargoItemDetailResp,
} from '@shared/api.interface';

@Controller('api/transport-batches')
export class TransportBatchController {
  constructor(private readonly transportBatchService: TransportBatchService) {}

  @Get()
  async getBatchList(
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ): Promise<TransportBatchListResp> {
    const params: TransportBatchListParams = {
      status: status as TransportBatchListParams['status'],
      keyword,
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 20,
    };
    return this.transportBatchService.getBatchList(params);
  }

  @CanRole(['admin', 'operator'])
  @NeedLogin()
  @Post()
  async createBatch(
    @Req() req: Request,
    @Body() body: CreateTransportBatchReq
  ): Promise<CreateTransportBatchResp> {
    const { userId } = req.userContext;
    return this.transportBatchService.createBatch(body, userId);
  }

  @Get(':id')
  async getBatchDetail(
    @Param('id') id: string
  ): Promise<TransportBatchDetailResp | null> {
    return this.transportBatchService.getBatchDetail(id);
  }

  @CanRole(['admin', 'operator'])
  @NeedLogin()
  @Patch(':id/status')
  async updateBatchStatus(
    @Param('id') id: string,
    @Body() body: UpdateBatchStatusReq
  ): Promise<UpdateBatchStatusResp> {
    return this.transportBatchService.updateBatchStatus(id, body);
  }

  @CanRole(['admin', 'operator'])
  @NeedLogin()
  @Patch(':id')
  async updateBatchInfo(
    @Param('id') id: string,
    @Body() body: UpdateBatchInfoReq
  ): Promise<UpdateBatchInfoResp> {
    return this.transportBatchService.updateBatchInfo(id, body);
  }

  @CanRole(['admin', 'operator'])
  @NeedLogin()
  @Patch('cargo-items/:cargoId')
  async updateCargoItem(
    @Param('cargoId') cargoId: string,
    @Body() body: UpdateCargoItemReq
  ): Promise<UpdateCargoItemResp> {
    return this.transportBatchService.updateCargoItem(cargoId, body);
  }

  @CanRole(['admin', 'operator'])
  @NeedLogin()
  @Post('cargo-items')
  async addCargoItem(
    @Body() body: AddCargoItemReq
  ): Promise<AddCargoItemResp> {
    return this.transportBatchService.addCargoItem(body);
  }

  @CanRole(['admin'])
  @NeedLogin()
  @Delete('cargo-items/:cargoId')
  async deleteCargoItem(
    @Param('cargoId') cargoId: string
  ): Promise<DeleteCargoItemResp> {
    return this.transportBatchService.deleteCargoItem(cargoId);
  }

  @Get('check-records/list')
  async getCheckRecordList(
    @Query('batchId') batchId?: string,
    @Query('nodeId') nodeId?: string,
    @Query('cargoId') cargoId?: string,
    @Query('checkStatus') checkStatus?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ): Promise<CheckRecordListResp> {
    const params: CheckRecordListParams = {
      batchId,
      nodeId,
      cargoId,
      checkStatus: checkStatus as CheckRecordListParams['checkStatus'],
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 20,
    };
    return this.transportBatchService.getCheckRecordList(params);
  }

  @Get('cargo-items/list')
  async getCargoItemList(
    @Query('batchId') batchId?: string,
    @Query('checkStatus') checkStatus?: string,
    @Query('keyword') keyword?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ): Promise<CargoItemListResp> {
    const params: CargoItemListParams = {
      batchId,
      checkStatus: checkStatus as CargoItemListParams['checkStatus'],
      keyword,
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 20,
    };
    return this.transportBatchService.getCargoItemList(params);
  }

  @Get('cargo-items/:id')
  async getCargoItemDetail(
    @Param('id') id: string
  ): Promise<CargoItemDetailResp | null> {
    return this.transportBatchService.getCargoItemDetail(id);
  }
}
