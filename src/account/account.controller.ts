import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AccountService } from './account.service';
import { AddBankAccountDto, UpdateSettingsDto } from './dto/update-settings.dto';

@ApiTags('account')
@UseGuards(JwtAuthGuard)
@Controller('account')
export class AccountController {
  constructor(private readonly service: AccountService) {}

  @Put('settings')
  @ApiOperation({ summary: 'Update account settings' })
  updateSettings(
    @CurrentUser() user: any,
    @Body() dto: UpdateSettingsDto,
  ) {
    return this.service.updateSettings(user._id.toString(), dto);
  }

  @Get('banks')
  @ApiOperation({ summary: 'List linked bank accounts' })
  getBankAccounts(@CurrentUser() user: any) {
    return this.service.getBankAccounts(user._id.toString());
  }

  @Post('banks')
  @ApiOperation({ summary: 'Link a bank account' })
  addBankAccount(
    @CurrentUser() user: any,
    @Body() dto: AddBankAccountDto,
  ) {
    return this.service.addBankAccount(user._id.toString(), dto);
  }

  @Delete('banks/:id')
  @ApiOperation({ summary: 'Remove a linked bank account' })
  removeBankAccount(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.service.removeBankAccount(id, user._id.toString());
  }
}
