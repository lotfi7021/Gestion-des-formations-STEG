import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../auth/guards/admin.guard';
import { ManualJwtGuard } from '../auth/guards/manual-jwt.guard';
import { ProposeSessionDto } from './dto/propose-session.dto';
import { PlanningCopilotService } from './planning-copilot.service';

@Controller('planning-copilot')
export class PlanningCopilotController {
  constructor(private readonly planningCopilot: PlanningCopilotService) {}

  @Post('propose')
  @UseGuards(ManualJwtGuard, AdminGuard)
  propose(@Body() dto: ProposeSessionDto) {
    return this.planningCopilot.propose(dto);
  }
}
