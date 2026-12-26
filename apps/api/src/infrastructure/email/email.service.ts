import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resend: Resend | null;
  private readonly fromAddress: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('EMAIL_API_KEY');
    this.fromAddress =
      this.configService.get<string>('EMAIL_FROM') ||
      'EthSwap <no-reply@ethswap.local>';

    if (apiKey && !apiKey.startsWith('re_your_')) {
      this.resend = new Resend(apiKey);
    } else {
      this.resend = null;
      this.logger.warn(
        'Resend EMAIL_API_KEY is not configured; emails will be logged to outbox without external dispatch.',
      );
    }
  }

  async sendTransactionalEmail(params: {
    to: string;
    subject: string;
    text: string;
  }): Promise<{ delivered: boolean; providerId?: string }> {
    if (!this.resend) {
      this.logger.log(
        { to: params.to, subject: params.subject },
        'Simulated email send (EMAIL_API_KEY not configured)',
      );
      return { delivered: true, providerId: 'dev-simulated' };
    }

    const result = await this.resend.emails.send({
      from: this.fromAddress,
      to: params.to,
      subject: params.subject,
      text: params.text,
    });

    if (result.error) {
      throw new Error(result.error.message);
    }

    return { delivered: true, providerId: result.data?.id };
  }

  isConfigured(): boolean {
    return this.resend !== null;
  }
}
