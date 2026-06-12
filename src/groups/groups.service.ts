import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Group, GroupDocument } from './schemas/group.schema';
import { Transaction, TransactionDocument } from '../transactions/schemas/transaction.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { StellarService } from '../stellar/stellar.service';
import {
  ContributeGroupDto,
  CreateGroupDto,
  InviteMemberDto,
} from './dto/create-group.dto';

@Injectable()
export class GroupsService {
  constructor(
    @InjectModel(Group.name) private groupModel: Model<GroupDocument>,
    @InjectModel(Transaction.name) private txModel: Model<TransactionDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private notifService: NotificationsService,
    private stellarService: StellarService,
  ) {}

  async findAll(userId: string) {
    return this.groupModel
      .find({ 'members.userId': new Types.ObjectId(userId) })
      .exec();
  }

  async findOne(id: string, userId: string) {
    const group = await this.groupModel.findById(id).exec();
    if (!group) throw new NotFoundException('Group not found');
    const isMember = group.members.some(
      (m) => m.userId.toString() === userId,
    );
    if (!isMember) throw new ForbiddenException();

    const paidCount = group.members.filter((m) => m.paid).length;
    const nextPayout = group.members.find((m) => m.isNext);

    return { ...group.toObject(), paidCount, nextPayout };
  }

  async create(userId: string, dto: CreateGroupDto) {
    return this.groupModel.create({
      creatorId: new Types.ObjectId(userId),
      ...dto,
      members: [
        {
          userId: new Types.ObjectId(userId),
          name: 'You',
          paid: false,
          owes: 0,
          isNext: dto.type === 'rotating',
          payoutOrder: 0,
        },
      ],
    });
  }

  async inviteMember(id: string, userId: string, dto: InviteMemberDto) {
    const group = await this.groupModel.findById(id).exec();
    if (!group) throw new NotFoundException('Group not found');
    if (group.creatorId.toString() !== userId) throw new ForbiddenException();

    const payoutOrder = group.members.length;
    group.members.push({
      userId: new Types.ObjectId(dto.userId),
      name: dto.name,
      paid: false,
      owes: 0,
      isNext: false,
      payoutOrder,
    });
    await group.save();

    await this.notifService.create(dto.userId, {
      title: `You were added to "${group.name}"`,
      body: 'A group savings pool is waiting for you.',
      icon: 'people-outline',
      iconBg: '#ECE7FF',
      iconColor: '#5E4FCD',
      type: 'group_invite',
      relatedId: group._id as Types.ObjectId,
    });

    return group;
  }

  async contribute(id: string, userId: string, dto: ContributeGroupDto) {
    const group = await this.groupModel.findById(id).exec();
    if (!group) throw new NotFoundException('Group not found');

    const memberIdx = group.members.findIndex(
      (m) => m.userId.toString() === userId,
    );
    if (memberIdx === -1) throw new ForbiddenException();

    // Stellar payment: contributor sends to group creator's wallet as escrow
    let stellarTxHash: string | undefined;
    const contributor = await this.userModel.findById(userId).select('stellarSecretKey stellarPublicKey').exec();
    const creator = await this.userModel.findById(group.creatorId).select('stellarPublicKey').exec();
    if (contributor?.stellarSecretKey && creator?.stellarPublicKey) {
      try {
        stellarTxHash = await this.stellarService.sendPayment(
          contributor.stellarSecretKey,
          creator.stellarPublicKey,
          group.asset ?? 'USDC',
          dto.amount.toFixed(7),
          `group:${group._id}`,
        );
      } catch {
        // Non-blocking
      }
    }

    group.members[memberIdx].paid = true;
    group.poolAmount += dto.amount;

    await this.txModel.create({
      userId: new Types.ObjectId(userId),
      type: 'group_contribution',
      amount: dto.amount,
      sign: 'credit',
      title: `${group.name} · contribution`,
      subtitle: `${group.type === 'rotating' ? 'Rotating savings' : 'Joint savings'} · Round ${group.currentRound}`,
      relatedId: group._id,
      relatedModel: 'Group',
      asset: group.asset,
      stellarTxHash,
    });

    if (group.type === 'rotating' && group.poolTarget &&
      group.poolAmount >= group.poolTarget) {
      await this.processPayout(group, userId);
    }

    await group.save();
    return group;
  }

  private async processPayout(group: GroupDocument, triggerUserId: string) {
    const nextMember = group.members.find((m) => m.isNext);
    if (!nextMember) return;

    await this.txModel.create({
      userId: nextMember.userId,
      type: 'group_payout',
      amount: group.poolAmount,
      sign: 'credit',
      title: `${group.name} payout`,
      subtitle: `Rotating savings · Round ${group.currentRound}`,
      relatedId: group._id,
      relatedModel: 'Group',
      asset: group.asset,
    });

    await this.notifService.create(nextMember.userId.toString(), {
      title: `Payout received from ${group.name}`,
      body: `$${group.poolAmount} was sent to your wallet.`,
      icon: 'cash-outline',
      iconBg: '#DCF0E5',
      iconColor: '#0B5D3E',
      type: 'group_payout',
      relatedId: group._id as Types.ObjectId,
    });

    group.poolAmount = 0;
    group.currentRound += 1;
    group.members.forEach((m) => (m.paid = false));

    const nextOrder = (nextMember.payoutOrder + 1) % group.members.length;
    group.members.forEach((m) => {
      m.isNext = m.payoutOrder === nextOrder;
    });
  }
}
