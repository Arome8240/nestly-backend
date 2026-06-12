import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { TransactionsService } from './transactions.service';

@ApiTags('transactions')
@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly service: TransactionsService) {}

  @Get()
  @ApiOperation({ summary: 'List transactions grouped by date' })
  findAll(@CurrentUser() user: any) {
    return this.service.findAll(user._id.toString());
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get IN/OUT totals for last 30 days' })
  summary(@CurrentUser() user: any) {
    return this.service.getSummary(user._id.toString());
  }
}
