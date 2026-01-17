import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CareTeamsService } from './care-teams.service';
import { CareTeamsController } from './care-teams.controller';
import { CareTeam, CareTeamSchema } from './schemas/care-team.schema';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CareTeam.name, schema: CareTeamSchema },
    ]),
    UsersModule,
  ],
  controllers: [CareTeamsController],
  providers: [CareTeamsService],
  exports: [CareTeamsService],
})
export class CareTeamsModule {}

