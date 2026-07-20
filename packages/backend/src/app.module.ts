import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LotesModule } from './lotes/lotes.module';
import { BlockchainModule } from './blockchain/blockchain.module';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    DatabaseModule,
    AuthModule,
    LotesModule,
    BlockchainModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
