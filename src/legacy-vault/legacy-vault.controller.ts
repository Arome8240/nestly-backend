import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { LegacyVaultService } from './legacy-vault.service';
import {
  AddBeneficiaryDto,
  CreateLegacyVaultDto,
  UpdateBeneficiaryDto,
} from './dto/legacy-vault.dto';

@ApiTags('legacy-vault')
@UseGuards(JwtAuthGuard)
@Controller('legacy-vault')
export class LegacyVaultController {
  constructor(private readonly service: LegacyVaultService) {}

  @Get()
  @ApiOperation({ summary: 'Get legacy vault with beneficiaries and check-in countdown' })
  getVault(@CurrentUser() user: any) {
    return this.service.getVault(user._id.toString());
  }

  @Post()
  @ApiOperation({ summary: 'Create or update legacy vault settings' })
  createOrUpdate(
    @CurrentUser() user: any,
    @Body() dto: CreateLegacyVaultDto,
  ) {
    return this.service.createOrUpdate(user._id.toString(), dto);
  }

  @Post('activate')
  @ApiOperation({ summary: 'Activate vault (draft → active)' })
  activate(@CurrentUser() user: any) {
    return this.service.activate(user._id.toString());
  }

  @Post('check-in')
  @ApiOperation({ summary: 'Record a check-in and reset countdown' })
  checkIn(@CurrentUser() user: any) {
    return this.service.checkIn(user._id.toString());
  }

  @Post('beneficiaries')
  @ApiOperation({ summary: 'Add a beneficiary' })
  addBeneficiary(
    @CurrentUser() user: any,
    @Body() dto: AddBeneficiaryDto,
  ) {
    return this.service.addBeneficiary(user._id.toString(), dto);
  }

  @Put('beneficiaries/:idx')
  @ApiOperation({ summary: 'Update beneficiary allocation (auto-rebalances)' })
  updateBeneficiary(
    @Param('idx', ParseIntPipe) idx: number,
    @CurrentUser() user: any,
    @Body() dto: UpdateBeneficiaryDto,
  ) {
    return this.service.updateBeneficiary(user._id.toString(), idx, dto);
  }

  @Delete('beneficiaries/:idx')
  @ApiOperation({ summary: 'Remove a beneficiary and rebalance allocations' })
  removeBeneficiary(
    @Param('idx', ParseIntPipe) idx: number,
    @CurrentUser() user: any,
  ) {
    return this.service.removeBeneficiary(user._id.toString(), idx);
  }
}
