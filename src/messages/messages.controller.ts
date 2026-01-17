import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserDocument } from '../users/schemas/user.schema';

@ApiTags('messages')
@Controller('messages')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @ApiOperation({ summary: 'Send a new message' })
  @ApiResponse({ status: 201, description: 'Message sent successfully' })
  async create(@Body() createDto: CreateMessageDto, @CurrentUser() user: UserDocument) {
    return this.messagesService.create(createDto, user);
  }

  @Get('conversation/:conversationId')
  @ApiOperation({ summary: 'Get messages for a conversation' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'before', required: false, type: String })
  @ApiResponse({ status: 200, description: 'List of messages' })
  async findAll(
    @Param('conversationId') conversationId: string,
    @Query('limit') limit?: string,
    @Query('before') before?: string,
    @CurrentUser() user?: UserDocument,
  ) {
    return this.messagesService.findAll(
      conversationId,
      user!,
      limit ? parseInt(limit, 10) : 50,
      before,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a message by ID' })
  @ApiResponse({ status: 200, description: 'Message details' })
  async findOne(@Param('id') id: string, @CurrentUser() user: UserDocument) {
    return this.messagesService.findOne(id, user);
  }

  @Put(':id/read')
  @ApiOperation({ summary: 'Mark a message as read' })
  @ApiResponse({ status: 200, description: 'Message marked as read' })
  async markAsRead(@Param('id') id: string, @CurrentUser() user: UserDocument) {
    return this.messagesService.markAsRead(id, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a message' })
  @ApiResponse({ status: 200, description: 'Message deleted' })
  async delete(@Param('id') id: string, @CurrentUser() user: UserDocument) {
    return this.messagesService.softDelete(id, user);
  }
}
