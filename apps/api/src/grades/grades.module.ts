import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GradesController } from './grades.controller';
import { GradesService } from './grades.service';

@Module({
  // Reuses the auth module's SessionGuard, which verifies the signed cookie
  // against the admin account before any grade data is read or written.
  imports: [AuthModule],
  controllers: [GradesController],
  providers: [GradesService],
})
export class GradesModule {}
