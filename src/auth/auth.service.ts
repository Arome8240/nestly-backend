import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import * as twilio from 'twilio';
import { Otp, OtpDocument } from './schemas/otp.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { StellarService } from '../stellar/stellar.service';

@Injectable()
export class AuthService {
  private twilioClient: twilio.Twilio | null = null;

  constructor(
    @InjectModel(Otp.name) private otpModel: Model<OtpDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
    private config: ConfigService,
    private stellarService: StellarService,
  ) {
    const sid = config.get<string>('twilio.accountSid');
    const token = config.get<string>('twilio.authToken');
    if (sid && token) {
      this.twilioClient = twilio.default(sid, token);
    }
  }

  async requestOtp(phone: string): Promise<{ message: string }> {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.otpModel.deleteMany({ phone });
    await this.otpModel.create({ phone, code, expiresAt });

    const fromNumber = this.config.get<string>('twilio.phoneNumber');
    if (this.twilioClient && fromNumber) {
      await this.twilioClient.messages.create({
        body: `Your Nestly code is ${code}`,
        from: fromNumber,
        to: phone,
      });
    }

    return { message: 'OTP sent' };
  }

  async verifyOtp(
    phone: string,
    code: string,
  ): Promise<{ accessToken: string; refreshToken: string; isNew: boolean }> {
    const otp = await this.otpModel
      .findOne({ phone, used: false })
      .sort({ createdAt: -1 })
      .exec();

    if (!otp || otp.code !== code || otp.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    await this.otpModel.updateOne({ _id: otp._id }, { used: true });

    let user = await this.userModel.findOne({ phone }).exec();
    let isNew = false;

    if (!user) {
      isNew = true;
      const keypair = this.stellarService.generateKeypair();
      user = await this.userModel.create({
        phone,
        stellarPublicKey: keypair.publicKey,
        stellarSecretKey: keypair.secretKey,
      });

      this.stellarService
        .fundTestnetAccount(keypair.publicKey)
        .then(() =>
          this.stellarService.createAccountWithTrustlines(keypair.secretKey),
        )
        .catch(() => {});
    }

    const tokens = await this.generateTokens(user);
    return { ...tokens, isNew };
  }

  async logout(userId: string, refreshToken: string): Promise<{ message: string }> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) return { message: 'Logged out' };

    for (const hash of user.refreshTokens ?? []) {
      if (await bcrypt.compare(refreshToken, hash)) {
        await this.userModel.updateOne(
          { _id: userId },
          { $pull: { refreshTokens: hash } },
        );
        break;
      }
    }
    return { message: 'Logged out' };
  }

  async biometricRegister(
    userId: string,
    token: string,
  ): Promise<{ message: string }> {
    const hash = await bcrypt.hash(token, 10);
    await this.userModel.updateOne({ _id: userId }, { biometricToken: hash });
    return { message: 'Biometric registered' };
  }

  async biometricLogin(
    token: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const users = await this.userModel
      .find({ biometricToken: { $exists: true } })
      .exec();

    for (const user of users) {
      if (user.biometricToken) {
        const match = await bcrypt.compare(token, user.biometricToken);
        if (match) return this.generateTokens(user);
      }
    }
    throw new UnauthorizedException('Biometric token not recognized');
  }

  async refresh(
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    let payload: { sub: string };
    try {
      payload = this.jwtService.verify(refreshToken, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.userModel.findById(payload.sub).exec();
    if (!user) throw new UnauthorizedException();

    const stored = user.refreshTokens ?? [];
    let matchedHash: string | null = null;
    for (const hash of stored) {
      if (await bcrypt.compare(refreshToken, hash)) {
        matchedHash = hash;
        break;
      }
    }
    if (!matchedHash) throw new UnauthorizedException('Refresh token revoked');

    // Rotate: remove used token, issue new pair
    await this.userModel.updateOne(
      { _id: user._id },
      { $pull: { refreshTokens: matchedHash } },
    );

    return this.generateTokens(user);
  }

  private async generateTokens(
    user: UserDocument,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = { sub: user._id.toString(), phone: user.phone };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('jwt.secret')!,
      expiresIn: this.config.get('jwt.expiresIn') as any,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('jwt.refreshSecret')!,
      expiresIn: this.config.get('jwt.refreshExpiresIn') as any,
    });

    const hash = await bcrypt.hash(refreshToken, 1);
    await this.userModel.updateOne(
      { _id: user._id },
      { $push: { refreshTokens: hash } },
    );

    return { accessToken, refreshToken };
  }
}
