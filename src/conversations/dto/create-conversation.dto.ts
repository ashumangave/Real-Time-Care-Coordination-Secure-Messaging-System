import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsEnum,
  IsArray,
  IsString,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { ConversationType } from '../../common/enums/conversation-type.enum';
import { Type } from 'class-transformer';

export class CreateConversationDto {
  @ApiProperty({ enum: ConversationType, example: ConversationType.ONE_ON_ONE })
  @IsEnum(ConversationType)
  @IsNotEmpty()
  type: ConversationType;

  @ApiProperty({
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
    description: 'Array of participant user IDs',
  })
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  participantIds: string[];

  @ApiProperty({ required: false, example: 'Cardiology Team Discussion' })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiProperty({ required: false, example: '507f1f77bcf86cd799439013' })
  @IsString()
  @IsOptional()
  careTeamId?: string;

  @ApiProperty({ required: false, example: 'PAT-12345' })
  @IsString()
  @IsOptional()
  patientId?: string;

  @ApiProperty({ required: false, example: 'ENC-67890' })
  @IsString()
  @IsOptional()
  encounterId?: string;
}

