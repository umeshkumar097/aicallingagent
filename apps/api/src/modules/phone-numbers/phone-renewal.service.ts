import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';

@Injectable()
export class PhoneRenewalService {
  private readonly logger = new Logger(PhoneRenewalService.name);

  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_6AM)
  async autoRenewNumbers() {
    this.logger.log('Running auto-renewal check...');

    const now = new Date();
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    const expiringNumbers = await this.prisma.phoneNumber.findMany({
      where: {
        status: 'ACTIVE',
        renewsAt: { lte: threeDaysFromNow },
      },
      include: { organization: { include: { wallet: true } } },
    });

    for (const num of expiringNumbers) {
      try {
        const wallet = num.organization.wallet;
        if (!wallet || !wallet.autoRenew) {
          this.logger.log(`Skipping renewal for ${num.number}: auto-renew disabled or no wallet`);
          continue;
        }

        const cost = num.monthlyCost * (1 + (num.markupPct || 20) / 100);
        if (wallet.balance < cost) {
          this.logger.warn(`Insufficient balance for ${num.number}: need ₹${cost}, have ₹${wallet.balance}`);
          continue;
        }

        await this.walletService.deduct(
          num.organizationId,
          cost,
          `Auto-renewal of ${num.number}`,
        );

        const renewsAt = new Date();
        renewsAt.setMonth(renewsAt.getMonth() + 1);

        await this.prisma.phoneNumber.update({
          where: { id: num.id },
          data: { renewsAt },
        });

        this.logger.log(`Auto-renewed ${num.number} for ₹${cost}`);
      } catch (err: any) {
        this.logger.error(`Auto-renewal failed for ${num.number}: ${err.message}`);
      }
    }

    this.logger.log(`Auto-renewal check complete: ${expiringNumbers.length} numbers processed`);
  }
}
