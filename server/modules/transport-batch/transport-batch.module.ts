import { Module } from '@nestjs/common';
import { TransportBatchController } from './transport-batch.controller';
import { TransportBatchService } from './transport-batch.service';

@Module({
  controllers: [TransportBatchController],
  providers: [TransportBatchService],
})
export class TransportBatchModule {}
