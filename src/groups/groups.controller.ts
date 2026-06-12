import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { GroupsService } from './groups.service';
import {
  ContributeGroupDto,
  CreateGroupDto,
  InviteMemberDto,
} from './dto/create-group.dto';

@ApiTags('groups')
@UseGuards(JwtAuthGuard)
@Controller('groups')
export class GroupsController {
  constructor(private readonly service: GroupsService) {}

  @Get()
  @ApiOperation({ summary: 'List groups the user belongs to' })
  findAll(@CurrentUser() user: any) {
    return this.service.findAll(user._id.toString());
  }

  @Post()
  @ApiOperation({ summary: 'Create a new group' })
  create(@CurrentUser() user: any, @Body() dto: CreateGroupDto) {
    return this.service.create(user._id.toString(), dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get group detail with members and pool' })
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.findOne(id, user._id.toString());
  }

  @Post(':id/members')
  @ApiOperation({ summary: 'Invite a member to the group' })
  inviteMember(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: InviteMemberDto,
  ) {
    return this.service.inviteMember(id, user._id.toString(), dto);
  }

  @Post(':id/contribute')
  @ApiOperation({ summary: 'Contribute to the group pool' })
  contribute(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: ContributeGroupDto,
  ) {
    return this.service.contribute(id, user._id.toString(), dto);
  }
}
