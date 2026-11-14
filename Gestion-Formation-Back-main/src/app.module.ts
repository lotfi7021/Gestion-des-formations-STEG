import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { typeOrmConfig } from './config/typeorm.config';
import { User } from './entities/user.entity';
import { Entreprise } from './entities/entreprise.entity';
import { Formation } from './entities/formation.entity';
import { Session } from './entities/session.entity';
import { Inscription } from './entities/inscription.entity';
import { Presence } from './entities/presence.entity';
import { Evaluation } from './entities/evaluation.entity';
import { SeedService } from './seed/seed.service';
import { FormationModule } from './modules/formation/formation.module';
import { SessionModule } from './modules/session/session.module';
import { UserModule } from './modules/user/user.module';
import { EntrepriseModule } from './modules/entreprise/entreprise.module';
import { PresenceModule } from './modules/presence/presence.module';
import { CertificateModule } from './modules/certificate/certificate.module';
import { NotificationModule } from './modules/notification/notification.module';
import { EvaluationModule } from './modules/evaluation/evaluation.module';
import { AuthModule } from './modules/auth/auth.module';
import { FormateurModule } from './modules/formateur/formateur.module';
import { InscriptionModule } from './modules/inscription/inscription.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { SessionDocumentModule } from './modules/session-document/session-document.module';
import { ChatbotModule } from './modules/chatbot/chatbot.module';
import { SignatureModule } from './modules/signature/signature.module';
import { AiModule } from './modules/ai/ai.module';
import { CheckinModule } from './modules/checkin/checkin.module';
import { PlanningCopilotModule } from './modules/planning-copilot/planning-copilot.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(typeOrmConfig),
    TypeOrmModule.forFeature([User, Entreprise, Formation, Session, Inscription, Presence, Evaluation]),
    FormationModule,
    SessionModule,
    UserModule,
    FormateurModule,
    EntrepriseModule,
    PresenceModule,
    CertificateModule,
    NotificationModule,
    EvaluationModule,
    AuthModule,
    InscriptionModule,
    TasksModule,
    SessionDocumentModule,
    ChatbotModule,
    SignatureModule,
    AiModule,
    CheckinModule,
    PlanningCopilotModule,
  ],
  controllers: [AppController],
  providers: [AppService, SeedService],
})
export class AppModule {}
