import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Session } from '../../entities/session.entity';
import { User } from '../../entities/user.entity';
import { ConvocationController } from './convocation.controller';
import { ConvocationService } from './convocation.service';
import { AuthModule } from '../auth/auth.module';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [TypeOrmModule.forFeature([Session, User]), AuthModule, MailModule],
  controllers: [ConvocationController],
  providers: [ConvocationService],
})
export class ConvocationModule {}
