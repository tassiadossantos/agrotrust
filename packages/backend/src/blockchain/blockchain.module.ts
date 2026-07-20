import { Module } from '@nestjs/common';
import { BlockchainService } from './blockchain.service';
import { BlockchainIndexer } from './blockchain.indexer';

@Module({
  providers: [BlockchainService, BlockchainIndexer],
  exports: [BlockchainService],
})
export class BlockchainModule {}
