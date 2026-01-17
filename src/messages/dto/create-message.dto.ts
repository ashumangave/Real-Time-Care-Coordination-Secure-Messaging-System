import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  MaxLength,
} from 'class-validator';

export class CreateMessageDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  @IsNotEmpty()
  @IsString()
  conversationId: string;

  @ApiProperty({ example: 'Patient vitals are stable. Continue monitoring.' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(10000) // HIPAA: reasonable message length limit
  content: string;

  @ApiProperty({ required: false, example: '507f1f77bcf86cd799439012' })
  @IsString()
  @IsOptional()
  replyTo?: string;

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  attachments?: string[];

  @ApiProperty({
    required: false,
    description: 'Idempotency key for duplicate prevention',
  })
  @IsString()
  @IsOptional()
  idempotencyKey?: string;
}

