import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CadenceModule } from './cadence/cadence.module';
import { EnrollmentModule } from './enrollment/enrollment.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CadenceModule,
    EnrollmentModule,
  ],
})
export class AppModule {}
