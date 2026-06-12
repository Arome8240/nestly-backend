import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
import { BankAccount, BankAccountDocument } from './schemas/bank-account.schema';
import { AddBankAccountDto, UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class AccountService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(BankAccount.name)
    private bankModel: Model<BankAccountDocument>,
  ) {}

  async updateSettings(userId: string, dto: UpdateSettingsDto) {
    const user = await this.userModel
      .findByIdAndUpdate(userId, dto, { new: true })
      .select('-stellarSecretKey -biometricToken -refreshTokens')
      .exec();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async getBankAccounts(userId: string) {
    return this.bankModel
      .find({ userId: new Types.ObjectId(userId) })
      .exec();
  }

  async addBankAccount(userId: string, dto: AddBankAccountDto) {
    if (dto.isPrimary) {
      await this.bankModel.updateMany(
        { userId: new Types.ObjectId(userId) },
        { isPrimary: false },
      );
    }
    return this.bankModel.create({
      userId: new Types.ObjectId(userId),
      ...dto,
    });
  }

  async removeBankAccount(id: string, userId: string) {
    const account = await this.bankModel.findById(id).exec();
    if (!account) throw new NotFoundException('Bank account not found');
    if (account.userId.toString() !== userId) {
      throw new NotFoundException('Bank account not found');
    }
    await account.deleteOne();
    return { message: 'Bank account removed' };
  }
}
