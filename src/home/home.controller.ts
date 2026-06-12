import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { HomeService } from './home.service';

@ApiTags('home')
@UseGuards(JwtAuthGuard)
@Controller('home')
export class HomeController {
  constructor(private readonly service: HomeService) {}

  @Get()
  @ApiOperation({ summary: 'Aggregated home screen data: balance, goals, transactions, streak, sparkline' })
  getSummary(@CurrentUser() user: any) {
    return this.service.getSummary(user._id.toString());
  }
}
