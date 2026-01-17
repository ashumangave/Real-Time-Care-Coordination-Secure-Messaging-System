import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CareTeam, CareTeamDocument } from './schemas/care-team.schema';
import { CreateCareTeamDto } from './dto/create-care-team.dto';
import { UpdateCareTeamDto } from './dto/update-care-team.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { UserDocument } from '../users/schemas/user.schema';
import { UserRole } from '../common/enums/user-role.enum';

@Injectable()
export class CareTeamsService {
  constructor(
    @InjectModel(CareTeam.name)
    private careTeamModel: Model<CareTeamDocument>,
  ) {}

  async create(
    createDto: CreateCareTeamDto,
    createdBy: UserDocument,
  ): Promise<CareTeamDocument> {
    // Verify patient exists and user has permission
    // In production, verify patientId against EHR system

    // Check if user is already a member
    const memberIds = createDto.members.map((m) => new Types.ObjectId(m.userId));
    if (memberIds.some((id) => id.equals(createdBy._id))) {
      throw new BadRequestException('Creator cannot be a member');
    }

    const careTeam = new this.careTeamModel({
      ...createDto,
      patientId: new Types.ObjectId(createDto.patientId),
      members: createDto.members.map((m) => ({
        userId: new Types.ObjectId(m.userId),
        role: m.role,
        addedAt: new Date(),
      })),
      createdBy: createdBy._id,
    });

    return careTeam.save();
  }

  async findAll(user: UserDocument): Promise<CareTeamDocument[]> {
    // Patients can only see their own care teams
    if (user.role === UserRole.PATIENT) {
      return this.careTeamModel
        .find({
          patientId: user._id,
          isActive: true,
        })
        .populate('members.userId', 'firstName lastName email role')
        .populate('patientId', 'firstName lastName email')
        .exec();
    }

    // Clinicians and coordinators see teams they're members of
    return this.careTeamModel
      .find({
        'members.userId': user._id,
        isActive: true,
      })
      .populate('members.userId', 'firstName lastName email role')
      .populate('patientId', 'firstName lastName email')
      .exec();
  }

  async findOne(id: string, user: UserDocument): Promise<CareTeamDocument> {
    const careTeam = await this.careTeamModel
      .findById(id)
      .populate('members.userId', 'firstName lastName email role')
      .populate('patientId', 'firstName lastName email')
      .exec();

    if (!careTeam) {
      throw new NotFoundException('Care team not found');
    }

    // Check access permissions
    this.checkAccess(careTeam, user);

    return careTeam;
  }

  async update(
    id: string,
    updateDto: UpdateCareTeamDto,
    user: UserDocument,
  ): Promise<CareTeamDocument> {
    const careTeam = await this.findOne(id, user);

    // Only creator or admin can update
    if (
      !careTeam.createdBy.equals(user._id) &&
      user.role !== UserRole.ADMIN
    ) {
      throw new ForbiddenException('Only creator or admin can update care team');
    }

    Object.assign(careTeam, updateDto);
    if (updateDto.isActive === false) {
      careTeam.deactivatedAt = new Date();
    }

    return careTeam.save();
  }

  async addMember(
    id: string,
    addMemberDto: AddMemberDto,
    user: UserDocument,
  ): Promise<CareTeamDocument> {
    const careTeam = await this.findOne(id, user);

    // Check permissions
    if (
      !careTeam.createdBy.equals(user._id) &&
      user.role !== UserRole.ADMIN &&
      user.role !== UserRole.CARE_COORDINATOR
    ) {
      throw new ForbiddenException('Insufficient permissions to add members');
    }

    // Check if user is already a member
    const isAlreadyMember = careTeam.members.some((m) =>
      m.userId.equals(new Types.ObjectId(addMemberDto.userId)),
    );
    if (isAlreadyMember) {
      throw new BadRequestException('User is already a member');
    }

    careTeam.members.push({
      userId: new Types.ObjectId(addMemberDto.userId),
      role: addMemberDto.role,
      addedAt: new Date(),
    });

    return careTeam.save();
  }

  async removeMember(
    id: string,
    memberId: string,
    user: UserDocument,
  ): Promise<CareTeamDocument> {
    const careTeam = await this.findOne(id, user);

    // Check permissions
    if (
      !careTeam.createdBy.equals(user._id) &&
      user.role !== UserRole.ADMIN
    ) {
      throw new ForbiddenException('Insufficient permissions to remove members');
    }

    careTeam.members = careTeam.members.filter(
      (m) => !m.userId.equals(new Types.ObjectId(memberId)),
    );

    return careTeam.save();
  }

  private checkAccess(careTeam: CareTeamDocument, user: UserDocument): void {
    // Patients can only access their own care teams
    if (user.role === UserRole.PATIENT) {
      if (!careTeam.patientId.equals(user._id)) {
        throw new ForbiddenException('Access denied');
      }
      return;
    }

    // Clinicians and coordinators must be members
    const isMember = careTeam.members.some((m) => m.userId.equals(user._id));
    if (!isMember && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Access denied');
    }
  }
}

