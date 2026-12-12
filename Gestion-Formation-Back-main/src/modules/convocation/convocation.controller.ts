import { Controller, Post, Param, UseGuards } from '@nestjs/common';
import { ConvocationService } from './convocation.service';
import { ManualJwtGuard } from '../auth/guards/manual-jwt.guard';
import { AdminGuard } from '../auth/guards/admin.guard';

@Controller('sessions')
@UseGuards(ManualJwtGuard, AdminGuard)
export class ConvocationController {
  constructor(private readonly convocationService: ConvocationService) {}

  @Post(':id/convocation')
  sendConvocations(@Param('id') id: string) {
    return this.convocationService.sendConvocations(id);
  }
}
