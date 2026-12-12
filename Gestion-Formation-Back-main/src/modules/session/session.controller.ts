import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, Query } from '@nestjs/common';
import { SessionService } from './session.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { ManualJwtGuard } from '../auth/guards/manual-jwt.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { AiService } from '../ai/ai.service';
import { GenerateSessionSummaryDto } from '../ai/dto/generate-session-summary.dto';

@Controller('sessions')
export class SessionController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly aiService: AiService,
  ) {}

  @Post()
  @UseGuards(ManualJwtGuard, AdminGuard)
  async create(@Body() dto: CreateSessionDto) {
    return this.sessionService.create(dto);
  }

  @Get()
  @UseGuards(ManualJwtGuard)
  async findAll(@Query('all') all?: string) {
    return this.sessionService.findAll(all === 'true');
  }

  @Get('mine')
  @UseGuards(ManualJwtGuard)
  findMine(@Req() req: any, @Query('type') type?: string) {
    return this.sessionService.findMySessions(req.user.sub, req.user.role, type);
  }

  @Get(':id')
  @UseGuards(ManualJwtGuard)
  findOne(@Param('id') id: string) {
    return this.sessionService.findOne(id);
  }

  @Post(':id/enroll')
  @UseGuards(ManualJwtGuard)
  enroll(@Param('id') id: string, @Req() req: any) {
    return this.sessionService.enroll(id, req.user.sub);
  }

  @Patch(':id')
  @UseGuards(ManualJwtGuard, AdminGuard)
  update(@Param('id') id: string, @Body() dto: UpdateSessionDto) {
    return this.sessionService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(ManualJwtGuard, AdminGuard)
  remove(@Param('id') id: string) {
    return this.sessionService.remove(id);
  }

  // ─── IA : résumé de session ───────────────────────────────────────────────

  /**
   * POST /sessions/:id/summary
   * Génère un résumé IA de la session (évaluations, documents).
   * Accessible aux admin et formateurs.
   */
  @Post(':id/summary')
  @UseGuards(ManualJwtGuard, AdminGuard)
  generateSummary(
    @Param('id') id: string,
    @Body() dto: GenerateSessionSummaryDto,
  ) {
    return this.aiService.generateSessionSummary(id, dto.additionalContext);
  }
}
