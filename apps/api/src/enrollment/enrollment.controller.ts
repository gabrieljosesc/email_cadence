import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import type { CreateEnrollmentDto, UpdateEnrollmentCadenceDto } from '@repo/shared';
import { EnrollmentService } from './enrollment.service';

@Controller('enrollments')
export class EnrollmentController {
  constructor(private readonly enrollmentService: EnrollmentService) {}

  @Post()
  async create(@Body() body: CreateEnrollmentDto) {
    return this.enrollmentService.create(body);
  }

  @Get(':id')
  async getState(@Param('id') id: string) {
    return this.enrollmentService.getState(id);
  }

  @Post(':id/update-cadence')
  async updateCadence(@Param('id') id: string, @Body() body: UpdateEnrollmentCadenceDto) {
    await this.enrollmentService.updateCadence(id, body.steps);
    return { ok: true };
  }
}
