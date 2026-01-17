import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Conversation, ConversationDocument } from './schemas/conversation.schema';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { UserDocument } from '../users/schemas/user.schema';
import { ConversationType } from '../common/enums/conversation-type.enum';
import { UserRole } from '../common/enums/user-role.enum';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectModel(Conversation.name)
    private conversationModel: Model<ConversationDocument>,
  ) {}

  async create(
    createDto: CreateConversationDto,
    user: UserDocument,
  ): Promise<ConversationDocument> {
    // Validate participants
    if (createDto.participantIds.length < 1) {
      throw new BadRequestException('At least one participant is required');
    }

    if (
      createDto.type === ConversationType.ONE_ON_ONE &&
      createDto.participantIds.length !== 1
    ) {
      throw new BadRequestException(
        'One-on-one conversations must have exactly one participant',
      );
    }

    // Ensure creator is included in participants for group conversations
    const participantIds = createDto.participantIds.map(
      (id) => new Types.ObjectId(id),
    );

    // Check if conversation already exists (for 1:1)
    if (createDto.type === ConversationType.ONE_ON_ONE) {
      const existing = await this.conversationModel.findOne({
        type: ConversationType.ONE_ON_ONE,
        participants: { $all: [user._id, participantIds[0]] },
        isDeleted: false,
      });

      if (existing) {
        return existing;
      }
    }

    const conversation = new this.conversationModel({
      ...createDto,
      participants: [user._id, ...participantIds],
      createdBy: user._id,
    });

    return conversation.save();
  }

  async findAll(user: UserDocument): Promise<ConversationDocument[]> {
    return this.conversationModel
      .find({
        participants: user._id,
        isDeleted: false,
      })
      .populate('participants', 'firstName lastName email role')
      .sort({ lastMessageAt: -1 })
      .exec();
  }

  async findOne(
    id: string,
    user: UserDocument,
  ): Promise<ConversationDocument> {
    const conversation = await this.conversationModel
      .findById(id)
      .populate('participants', 'firstName lastName email role')
      .populate('careTeamId')
      .exec();

    if (!conversation || conversation.isDeleted) {
      throw new NotFoundException('Conversation not found');
    }

    // Check if user is a participant
    const isParticipant = conversation.participants.some((p) =>
      (p as any)._id.equals(user._id),
    );

    if (!isParticipant && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Access denied');
    }

    return conversation;
  }

  async archive(id: string, user: UserDocument): Promise<ConversationDocument> {
    const conversation = await this.findOne(id, user);
    conversation.isArchived = true;
    conversation.archivedAt = new Date();
    return conversation.save();
  }

  async unarchive(
    id: string,
    user: UserDocument,
  ): Promise<ConversationDocument> {
    const conversation = await this.findOne(id, user);
    conversation.isArchived = false;
    conversation.archivedAt = undefined;
    return conversation.save();
  }

  async softDelete(
    id: string,
    user: UserDocument,
  ): Promise<ConversationDocument> {
    const conversation = await this.findOne(id, user);
    conversation.isDeleted = true;
    conversation.deletedAt = new Date();
    return conversation.save();
  }

  async updateLastMessage(
    conversationId: Types.ObjectId,
    messageId: Types.ObjectId,
  ): Promise<void> {
    await this.conversationModel.findByIdAndUpdate(conversationId, {
      lastMessageAt: new Date(),
      lastMessageId: messageId,
    });
  }
}

