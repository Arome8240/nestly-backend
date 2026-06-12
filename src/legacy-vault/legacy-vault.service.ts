import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  LegacyVault,
  LegacyVaultDocument,
  Beneficiary,
} from './schemas/legacy-vault.schema';
import {
  AddBeneficiaryDto,
  CreateLegacyVaultDto,
  UpdateBeneficiaryDto,
} from './dto/legacy-vault.dto';

const ALLOCATION_COLORS = [
  '#1F8A5B',
  '#5B8DEF',
  '#8B7CF6',
  '#C9A961',
  '#E07856',
];

@Injectable()
export class LegacyVaultService {
  constructor(
    @InjectModel(LegacyVault.name)
    private vaultModel: Model<LegacyVaultDocument>,
  ) {}

  async getVault(userId: string) {
    const vault = await this.vaultModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .exec();
    if (!vault) throw new NotFoundException('Legacy vault not found');

    const nextCheckIn = this.nextCheckInDate(vault.lastCheckIn, vault.cadence);
    const daysUntilCheckIn = this.daysUntil(nextCheckIn);
    const cadenceMonths = parseInt(vault.cadence);
    const cadenceDays = cadenceMonths * 30;
    const elapsed = vault.lastCheckIn
      ? Math.floor(
          (Date.now() - vault.lastCheckIn.getTime()) / (1000 * 60 * 60 * 24),
        )
      : 0;
    const progress = Math.min(elapsed / cadenceDays, 1);

    return { ...vault.toObject(), nextCheckIn, daysUntilCheckIn, progress };
  }

  async createOrUpdate(userId: string, dto: CreateLegacyVaultDto) {
    const existing = await this.vaultModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .exec();

    if (existing) {
      Object.assign(existing, dto);
      await existing.save();
      return existing;
    }

    return this.vaultModel.create({
      userId: new Types.ObjectId(userId),
      lastCheckIn: new Date(),
      ...(dto as any),
    });
  }

  async activate(userId: string) {
    const vault = await this.vaultModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .exec();
    if (!vault) throw new NotFoundException('Legacy vault not found');
    if (vault.beneficiaries.length === 0) {
      throw new BadRequestException(
        'Add at least one beneficiary before activating',
      );
    }
    vault.status = 'active';
    await vault.save();
    return vault;
  }

  async checkIn(userId: string) {
    const vault = await this.vaultModel
      .findOneAndUpdate(
        { userId: new Types.ObjectId(userId) },
        { lastCheckIn: new Date() },
        { new: true },
      )
      .exec();
    if (!vault) throw new NotFoundException('Legacy vault not found');
    return vault;
  }

  async addBeneficiary(userId: string, dto: AddBeneficiaryDto) {
    const vault = await this.vaultModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .exec();
    if (!vault) throw new NotFoundException('Legacy vault not found');

    const colorIdx = vault.beneficiaries.length % ALLOCATION_COLORS.length;
    const newBeneficiary: Beneficiary = {
      name: dto.name,
      relation: dto.relation as any,
      avatarIdx: dto.avatarIdx ?? vault.beneficiaries.length,
      pct: dto.pct,
      color: ALLOCATION_COLORS[colorIdx],
    };

    vault.beneficiaries.push(newBeneficiary);
    vault.beneficiaries = this.rebalance(
      vault.beneficiaries,
      vault.beneficiaries.length - 1,
      dto.pct,
    );

    await vault.save();
    return vault;
  }

  async updateBeneficiary(
    userId: string,
    beneficiaryIdx: number,
    dto: UpdateBeneficiaryDto,
  ) {
    const vault = await this.vaultModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .exec();
    if (!vault) throw new NotFoundException('Legacy vault not found');
    if (!vault.beneficiaries[beneficiaryIdx]) {
      throw new NotFoundException('Beneficiary not found');
    }

    vault.beneficiaries = this.rebalance(
      vault.beneficiaries,
      beneficiaryIdx,
      dto.pct,
    );
    vault.markModified('beneficiaries');
    await vault.save();
    return vault;
  }

  async removeBeneficiary(userId: string, beneficiaryIdx: number) {
    const vault = await this.vaultModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .exec();
    if (!vault) throw new NotFoundException('Legacy vault not found');

    vault.beneficiaries.splice(beneficiaryIdx, 1);

    const count = vault.beneficiaries.length;
    if (count > 0) {
      const even = parseFloat((100 / count).toFixed(1));
      vault.beneficiaries.forEach((b, i) => {
        b.pct = i === count - 1
          ? parseFloat((100 - even * (count - 1)).toFixed(1))
          : even;
      });
    }

    vault.markModified('beneficiaries');
    await vault.save();
    return vault;
  }

  private rebalance(
    list: Beneficiary[],
    changedIdx: number,
    newPct: number,
  ): Beneficiary[] {
    if (list.length === 1) {
      list[0].pct = 100;
      return list;
    }

    const others = list.filter((_, i) => i !== changedIdx);
    const remaining = 100 - newPct;
    const totalOthers = others.reduce((s, b) => s + b.pct, 0);

    list[changedIdx].pct = newPct;
    others.forEach((b) => {
      b.pct =
        totalOthers > 0
          ? parseFloat(((b.pct / totalOthers) * remaining).toFixed(1))
          : parseFloat((remaining / others.length).toFixed(1));
    });

    return list;
  }

  private nextCheckInDate(lastCheckIn: Date, cadence: string): Date {
    const months = parseInt(cadence);
    const d = new Date(lastCheckIn ?? new Date());
    d.setMonth(d.getMonth() + months);
    return d;
  }

  private daysUntil(target: Date): number {
    return Math.max(
      0,
      Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
    );
  }
}
