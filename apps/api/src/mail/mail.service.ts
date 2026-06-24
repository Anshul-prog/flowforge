import { Injectable, Logger } from '@nestjs/common';

/** Sends transactional email via the Resend REST API. No-ops (warns) without RESEND_API_KEY. */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  async send(to: string, subject: string, html: string): Promise<boolean> {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      this.logger.warn('RESEND_API_KEY not set — skipping email send.');
      return false;
    }
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM ?? 'FlowForge <onboarding@resend.dev>',
          to,
          subject,
          html,
        }),
      });
      if (!response.ok) {
        this.logger.warn(`Email send failed with status ${response.status}`);
        return false;
      }
      return true;
    } catch (error) {
      this.logger.warn(`Email send error: ${String(error)}`);
      return false;
    }
  }
}
