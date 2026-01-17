import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ConversationsService } from './conversations.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserDocument } from '../users/schemas/user.schema';

@ApiTags('conversations')
@Controller('conversations')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new conversation' })
  @ApiResponse({ status: 201, description: 'Conversation created successfully' })
  async create(
    @Body() createDto: CreateConversationDto,
    @CurrentUser() user: UserDocument,
  ) {
    return this.conversationsService.create(createDto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Get all conversations for current user' })
  @ApiResponse({ status: 200, description: 'List of conversations' })
  async findAll(@CurrentUser() user: UserDocument) {
    return this.conversationsService.findAll(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a conversation by ID' })
  @ApiResponse({ status: 200, description: 'Conversation details' })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: UserDocument,
  ) {
    return this.conversationsService.findOne(id, user);
  }

  @Put(':id/archive')
  @ApiOperation({ summary: 'Archive a conversation' })
  @ApiResponse({ status: 200, description: 'Conversation archived' })
  async archive(@Param('id') id: string, @CurrentUser() user: UserDocument) {
    return this.conversationsService.archive(id, user);
  }

  @Put(':id/unarchive')
  @ApiOperation({ summary: 'Unarchive a conversation' })
  @ApiResponse({ status: 200, description: 'Conversation unarchived' })
  async unarchive(
    @Param('id') id: string,
    @CurrentUser() user: UserDocument,
  ) {
    return this.conversationsService.unarchive(id, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a conversation' })
  @ApiResponse({ status: 200, description: 'Conversation deleted' })
  async delete(@Param('id') id: string, @CurrentUser() user: UserDocument) {
    return this.conversationsService.softDelete(id, user);
  }
}

