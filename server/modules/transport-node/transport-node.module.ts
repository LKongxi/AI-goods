import { Module } from '@nestjs/common';
import { TransportNodeController } from './transport-node.controller';
import { TransportNodeService } from './transport-node.service';

@Module({
  controllers: [TransportNodeController],
  providers: [TransportNodeService],
})
export class TransportNodeModule {}
