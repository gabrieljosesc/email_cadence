import { Module } from '@nestjs/common';
import { CadenceModule } from '../cadence/cadence.module';
import { EnrollmentController } from './enrollment.controller';
import { EnrollmentService } from './enrollment.service';
import { TemporalService } from './temporal.service';

@Module({
  imports: [CadenceModule],
  controllers: [EnrollmentController],
  providers: [EnrollmentService, TemporalService],
})
export class EnrollmentModule {}
