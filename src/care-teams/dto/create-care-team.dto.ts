import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class CareTeamMemberDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  @IsNotEmpty()
  @IsString()
  userId: string;

  @ApiProperty({ example: 'primary_physician' })
  @IsNotEmpty()
  @IsString()
  role: string;
}

export class CreateCareTeamDto {
  @ApiProperty({ example: 'Cardiology Care Team' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({ required: false, example: 'Care team for patient with heart condition' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  @IsNotEmpty()
  @IsString()
  patientId: string;

  @ApiProperty({ type: [CareTeamMemberDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CareTeamMemberDto)
  members: CareTeamMemberDto[];
}
