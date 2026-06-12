import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { SavingsService } from './savings.service';

@ApiTags('savings')
@UseGuards(JwtAuthGuard)
@Controller('savings')
export class SavingsController {
  constructor(private readonly service: SavingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get savings summary (locked, flexible, total)' })
  getSummary(@CurrentUser() user: any) {
    return this.service.getSummary(user._id.toString());
  }
}
