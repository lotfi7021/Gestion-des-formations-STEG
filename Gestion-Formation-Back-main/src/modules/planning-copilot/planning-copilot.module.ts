import { Module } from '@nestjs/common';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Evaluation } from '../../entities/evaluation.entity';
import { Formation } from '../../entities/formation.entity';
import { Session } from '../../entities/session.entity';
import { User } from '../../entities/user.entity';
import { AuthModule } from '../auth/auth.module';
import { CandidatesService } from './context/candidates.service';
import { HistoryService } from './context/history.service';
import {
  FORMATIONS_REPOSITORY,
  SESSIONS_REPOSITORY,
  USERS_REPOSITORY,
} from './context/repositories.tokens';
import { EvaluationIndexerService } from './indexing/evaluation-indexer.service';
import { PlanningCopilotController } from './planning-copilot.controller';
import { PlanningCopilotService } from './planning-copilot.service';
import { RagClientService } from './rag-client.service';

@Module({
  imports: [TypeOrmModule.forFeature([Formation, Session, User, Evaluation]), AuthModule],
  controllers: [PlanningCopilotController],
  providers: [
    PlanningCopilotService,
    CandidatesService,
    HistoryService,
    RagClientService,
    EvaluationIndexerService,
    { provide: USERS_REPOSITORY, useExisting: getRepositoryToken(User) },
    { provide: SESSIONS_REPOSITORY, useExisting: getRepositoryToken(Session) },
    { provide: FORMATIONS_REPOSITORY, useExisting: getRepositoryToken(Formation) },
  ],
  exports: [RagClientService, EvaluationIndexerService],
})
export class PlanningCopilotModule {}
