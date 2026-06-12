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
import { GoalsService } from './goals.service';
import { CreateGoalDto } from './dto/create-goal.dto';
import { ContributeGoalDto } from './dto/contribute-goal.dto';

@ApiTags('goals')
@UseGuards(JwtAuthGuard)
@Controller('goals')
export class GoalsController {
  constructor(private readonly service: GoalsService) {}

  @Get()
  @ApiOperation({ summary: 'List all goals with progress' })
  findAll(@CurrentUser() user: any) {
    return this.service.findAll(user._id.toString());
  }

  @Post()
  @ApiOperation({ summary: 'Create a new goal' })
  create(@CurrentUser() user: any, @Body() dto: CreateGoalDto) {
    return this.service.create(user._id.toString(), dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get goal detail with weekly chart data' })
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.findOne(id, user._id.toString());
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update goal metadata' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: Partial<CreateGoalDto>,
  ) {
    return this.service.update(id, user._id.toString(), dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a goal' })
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.remove(id, user._id.toString());
  }

  @Post(':id/contribute')
  @ApiOperation({ summary: 'Contribute funds to a goal' })
  contribute(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: ContributeGoalDto,
  ) {
    return this.service.contribute(id, user._id.toString(), dto);
  }

  @Get(':id/contributions')
  @ApiOperation({ summary: 'Get weekly contribution history' })
  contributions(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.getWeeklyContributions(id);
  }
}
