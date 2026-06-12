import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Transaction, TransactionDocument } from './schemas/transaction.schema';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectModel(Transaction.name)
    private txModel: Model<TransactionDocument>,
  ) {}

  async findAll(userId: string) {
    const txs = await this.txModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(100)
      .exec();

    const sections = this.groupByDate(txs);
    return { sections };
  }

  async getSummary(userId: string) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const txs = await this.txModel
      .find({
        userId: new Types.ObjectId(userId),
        createdAt: { $gte: thirtyDaysAgo },
      })
      .exec();

    const inTotal = txs
      .filter((t) => t.sign === 'credit')
      .reduce((s, t) => s + t.amount, 0);

    const outTotal = txs
      .filter((t) => t.sign === 'debit')
      .reduce((s, t) => s + t.amount, 0);

    return { in: inTotal, out: outTotal, period: '30d' };
  }

  private groupByDate(txs: TransactionDocument[]) {
    const now = new Date();
    const today = now.toDateString();
    const yesterday = new Date(now.getTime() - 86400000).toDateString();

    const map = new Map<string, TransactionDocument[]>();

    for (const tx of txs) {
      const d = new Date(tx['createdAt']);
      let label: string;

      if (d.toDateString() === today) {
        label = 'Today';
      } else if (d.toDateString() === yesterday) {
        label = 'Yesterday';
      } else {
        const diff = Math.floor(
          (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24),
        );
        if (diff <= 7) {
          label = 'This week';
        } else {
          label = d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          });
        }
      }

      const group = map.get(label) ?? [];
      group.push(tx);
      map.set(label, group);
    }

    return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
  }
}
