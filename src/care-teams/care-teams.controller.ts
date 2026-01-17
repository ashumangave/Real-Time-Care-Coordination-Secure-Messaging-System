import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CareTeamsService } from './care-teams.service';
import { CreateCareTeamDto } from './dto/create-care-team.dto';
import { UpdateCareTeamDto } from './dto/update-care-team.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserDocument } from '../users/schemas/user.schema';
import { UserRole } from '../common/enums/user-role.enum';

@ApiTags('care-teams')
@Controller('care-teams')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class CareTeamsController {
  constructor(private readonly careTeamsService: CareTeamsService) {}

  @Post()
  @Roles(UserRole.CLINICIAN, UserRole.CARE_COORDINATOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new care team' })
  @ApiResponse({ status: 201, description: 'Care team created successfully' })
  async create(@Body() createDto: CreateCareTeamDto, @CurrentUser() user: UserDocument) {
    return this.careTeamsService.create(createDto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Get all care teams for current user' })
  @ApiResponse({ status: 200, description: 'List of care teams' })
  async findAll(@CurrentUser() user: UserDocument) {
    return this.careTeamsService.findAll(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a care team by ID' })
  @ApiResponse({ status: 200, description: 'Care team details' })
  @ApiResponse({ status: 404, description: 'Care team not found' })
  async findOne(@Param('id') id: string, @CurrentUser() user: UserDocument) {
    return this.careTeamsService.findOne(id, user);
  }

  @Put(':id')
  @Roles(UserRole.CARE_COORDINATOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a care team' })
  @ApiResponse({ status: 200, description: 'Care team updated' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateCareTeamDto,
    @CurrentUser() user: UserDocument,
  ) {
    return this.careTeamsService.update(id, updateDto, user);
  }

  @Post(':id/members')
  @Roles(UserRole.CARE_COORDINATOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Add a member to a care team' })
  @ApiResponse({ status: 200, description: 'Member added' })
  async addMember(
    @Param('id') id: string,
    @Body() addMemberDto: AddMemberDto,
    @CurrentUser() user: UserDocument,
  ) {
    return this.careTeamsService.addMember(id, addMemberDto, user);
  }

  @Delete(':id/members/:memberId')
  @Roles(UserRole.CARE_COORDINATOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Remove a member from a care team' })
  @ApiResponse({ status: 200, description: 'Member removed' })
  async removeMember(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @CurrentUser() user: UserDocument,
  ) {
    return this.careTeamsService.removeMember(id, memberId, user);
  }
}
