import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import type { Cadence, CreateCadenceDto, UpdateCadenceDto } from '@repo/shared';
import { CadenceService } from './cadence.service';

@Controller('cadences')
export class CadenceController {
  constructor(private readonly cadenceService: CadenceService) {}

  @Post()
  create(@Body() body: CreateCadenceDto): Cadence {
    return this.cadenceService.create(body);
  }

  @Get(':id')
  findOne(@Param('id') id: string): Cadence {
    return this.cadenceService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: UpdateCadenceDto): Cadence {
    return this.cadenceService.update(id, body);
  }
}
