import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(private prisma: PrismaService) {}

  async getOrCreateWallet(orgId: string) {
    let wallet = await this.prisma.wallet.findUnique({ where: { organizationId: orgId } });
    if (!wallet) {
      wallet = await this.prisma.wallet.create({ data: { organizationId: orgId } });
    }
    return wallet;
  }

  async getBalance(orgId: string) {
    const wallet = await this.getOrCreateWallet(orgId);
    return { balance: wallet.balance, currency: wallet.currency, autoRenew: wallet.autoRenew };
  }

  async addFunds(orgId: string, amount: number, paymentMethod?: string, stripePaymentIntentId?: string) {
    const wallet = await this.getOrCreateWallet(orgId);
    const [updated] = await this.prisma.$transaction([
      this.prisma.wallet.update({
        where: { id: wallet.id },
        data: { balance: { increment: amount } },
      }),
      this.prisma.walletTransaction.create({
        data: {
          walletId: wallet.id,
          amount,
          type: 'CREDIT',
          description: `Added ₹${amount} to wallet`,
          paymentMethod,
          stripePaymentIntentId,
          status: 'COMPLETED',
        },
      }),
    ]);
    return updated;
  }

  async deduct(orgId: string, amount: number, description: string) {
    const wallet = await this.getOrCreateWallet(orgId);
    if (wallet.balance < amount) throw new Error('Insufficient wallet balance');

    const [updated] = await this.prisma.$transaction([
      this.prisma.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: amount } },
      }),
      this.prisma.walletTransaction.create({
        data: {
          walletId: wallet.id,
          amount: -amount,
          type: 'DEBIT',
          description,
          status: 'COMPLETED',
        },
      }),
    ]);
    return updated;
  }

  async getTransactions(orgId: string, limit = 50) {
    const wallet = await this.getOrCreateWallet(orgId);
    return this.prisma.walletTransaction.findMany({
      where: { walletId: wallet.id },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async ensureBalance(orgId: string, amount: number) {
    const wallet = await this.getOrCreateWallet(orgId);
    return wallet.balance >= amount;
  }

  async setAutoRenew(orgId: string, autoRenew: boolean) {
    const wallet = await this.getOrCreateWallet(orgId);
    return this.prisma.wallet.update({
      where: { id: wallet.id },
      data: { autoRenew },
    });
  }
}
