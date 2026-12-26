import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { PrismaService } from '../database/prisma.service';
import { EmailService } from '../infrastructure/email/email.service';
import { NotificationsService } from '../modules/notifications/notifications.service';

export const ETHSWAP_JOB_QUEUE = 'ethswap-jobs';

@Injectable()
export class BackgroundJobsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BackgroundJobsService.name);
  private connection: IORedis | null = null;
  private queue: Queue | null = null;
  private worker: Worker | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async onModuleInit(): Promise<void> {
    const redisUrl = this.configService.get<string>('REDIS_URL');
    if (!redisUrl || this.configService.get<string>('NODE_ENV') === 'test') {
      this.logger.log(
        'REDIS_URL not configured or test environment; BullMQ workers disabled.',
      );
      return;
    }

    try {
      this.connection = new IORedis(redisUrl, {
        maxRetriesPerRequest: null,
        lazyConnect: true,
      });
      await this.connection.connect();

      this.queue = new Queue(ETHSWAP_JOB_QUEUE, {
        connection: this.connection,
      });

      this.worker = new Worker(
        ETHSWAP_JOB_QUEUE,
        async (job) => {
          switch (job.name) {
            case 'process-email-outbox':
              await this.processEmailOutbox();
              break;
            case 'expire-listings':
              await this.expireElapsedListings();
              break;
            case 'cleanup-expired-tokens':
              await this.cleanupExpiredTokens();
              break;
            default:
              this.logger.warn(`Unknown job name: ${job.name}`);
          }
        },
        { connection: this.connection },
      );

      await this.queue.add(
        'process-email-outbox',
        {},
        { repeat: { every: 30_000 }, jobId: 'repeat-email-outbox' },
      );
      await this.queue.add(
        'expire-listings',
        {},
        { repeat: { every: 60 * 60 * 1000 }, jobId: 'repeat-expire-listings' },
      );
      await this.queue.add(
        'cleanup-expired-tokens',
        {},
        { repeat: { every: 6 * 60 * 60 * 1000 }, jobId: 'repeat-cleanup-tokens' },
      );

      this.logger.log('BullMQ background job workers initialized.');
    } catch (err) {
      this.logger.warn(
        `Redis unavailable; background workers skipped: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
    await this.queue?.close();
    await this.connection?.quit();
  }

  /**
   * Transactional Outbox processor (Section 15):
   * Reads PENDING emails, dispatches via EmailService, retries with backoff on transient errors.
   */
  async processEmailOutbox(): Promise<number> {
    const due = await this.prisma.emailOutbox.findMany({
      where: {
        status: 'PENDING',
        nextAttemptAt: { lte: new Date() },
      },
      orderBy: { createdAt: 'asc' },
      take: 25,
    });

    let processed = 0;
    for (const item of due) {
      try {
        await this.emailService.sendTransactionalEmail({
          to: item.recipient,
          subject: `EthSwap: ${item.eventType.replace(/_/g, ' ')}`,
          text: JSON.stringify(item.payload, null, 2),
        });

        await this.prisma.emailOutbox.update({
          where: { id: item.id },
          data: {
            status: 'SENT',
            attempts: { increment: 1 },
            sentAt: new Date(),
            lastError: null,
          },
        });
        processed += 1;
      } catch (err) {
        const nextAttempts = item.attempts + 1;
        const backoffMs = Math.min(30 * 60_000, 15_000 * 2 ** nextAttempts);
        await this.prisma.emailOutbox.update({
          where: { id: item.id },
          data: {
            status: nextAttempts >= 5 ? 'FAILED' : 'PENDING',
            attempts: nextAttempts,
            lastError: err instanceof Error ? err.message : String(err),
            nextAttemptAt: new Date(Date.now() + backoffMs),
          },
        });
      }
    }
    return processed;
  }

  async expireElapsedListings(): Promise<number> {
    const now = new Date();
    const expired = await this.prisma.listing.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { lte: now },
      },
      take: 100,
    });

    for (const listing of expired) {
      await this.prisma.listing.updateMany({
        where: { id: listing.id, status: 'ACTIVE' },
        data: { status: 'EXPIRED' },
      });
      await this.notificationsService.create({
        recipientId: listing.ownerId,
        type: 'LISTING_EXPIRED',
        title: 'Listing expired',
        body: `Your listing "${listing.title}" has reached the end of its publication period. You can renew it from My Listings.`,
        resourceType: 'LISTING',
        resourceId: listing.id,
        idempotencyKey: `listing-expired-${listing.id}-${listing.expiresAt?.toISOString()}`,
      });
    }
    return expired.length;
  }

  async cleanupExpiredTokens(): Promise<void> {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    await this.prisma.authToken.deleteMany({
      where: { expiresAt: { lt: cutoff } },
    });
  }
}
