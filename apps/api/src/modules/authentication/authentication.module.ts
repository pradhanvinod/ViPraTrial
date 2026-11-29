import { Global, Module } from '@nestjs/common';
import { AuthenticationController } from './authentication.controller';
import { AuthenticationService } from './authentication.service';
import { AuthGuard, OptionalAuthGuard } from './auth.guard';

@Global()
@Module({
  controllers: [AuthenticationController],
  providers: [AuthenticationService, AuthGuard, OptionalAuthGuard],
  exports: [AuthenticationService, AuthGuard, OptionalAuthGuard],
})
export class AuthenticationModule {}
