import { Body, Controller, Post, UseGuards, HttpCode } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { BiometricLoginDto, BiometricRegisterDto } from './dto/biometric.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('auth')
@SkipThrottle()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('request-otp')
  @SkipThrottle({ default: false })
  @Throttle({ default: { ttl: 60000, limit: 3 } })
  @ApiOperation({ summary: 'Send OTP to phone number (rate limited: 3/min)' })
  requestOtp(@Body() dto: RequestOtpDto) {
    return this.authService.requestOtp(dto.phone);
  }

  @Post('verify-otp')
  @ApiOperation({ summary: 'Verify OTP and receive tokens' })
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto.phone, dto.code);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token' })
  refresh(@Body('refreshToken') refreshToken: string) {
    return this.authService.refresh(refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @Post('biometric-register')
  @ApiOperation({ summary: 'Register biometric token' })
  biometricRegister(
    @CurrentUser() user: any,
    @Body() dto: BiometricRegisterDto,
  ) {
    return this.authService.biometricRegister(
      user._id.toString(),
      dto.token,
    );
  }

  @Post('biometric-login')
  @ApiOperation({ summary: 'Login with biometric token' })
  biometricLogin(@Body() dto: BiometricLoginDto) {
    return this.authService.biometricLogin(dto.token);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Revoke refresh token and sign out' })
  logout(
    @CurrentUser() user: any,
    @Body('refreshToken') refreshToken: string,
  ) {
    return this.authService.logout(user._id.toString(), refreshToken);
  }
}
