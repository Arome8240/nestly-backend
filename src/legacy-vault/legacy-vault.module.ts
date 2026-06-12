import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LegacyVault, LegacyVaultSchema } from './schemas/legacy-vault.schema';
import { LegacyVaultService } from './legacy-vault.service';
import { LegacyVaultController } from './legacy-vault.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LegacyVault.name, schema: LegacyVaultSchema },
    ]),
  ],
  controllers: [LegacyVaultController],
  providers: [LegacyVaultService],
})
export class LegacyVaultModule {}
