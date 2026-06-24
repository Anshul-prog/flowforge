import { prisma } from '@flowforge/db';
import { logger } from './logger';

/** Sends an email via the Resend REST API. No-ops (warns) if RESEND_API_KEY is unset. */
export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    logger.warn('RESEND_API_KEY not set — skipping email send.');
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
      logger.warn({ status: response.status }, 'Email send failed');
      return false;
    }
    return true;
  } catch (error) {
    logger.warn({ err: String(error) }, 'Email send error');
    return false;
  }
}

/** Emails the org owner when one of their workflow executions fails. */
export async function sendExecutionFailureAlert(
  executionId: string,
  orgId: string,
  workflowName: string,
  errorMessage: string,
): Promise<void> {
  try {
    const org = await prisma.organization.findUnique({ where: { id: orgId }, include: { owner: true } });
    const email = org?.owner.email;
    if (!email) {
      return;
    }
    await sendEmail(
      email,
      `FlowForge: workflow "${workflowName}" failed`,
      `<p>Execution <code>${executionId}</code> of <strong>${workflowName}</strong> failed.</p><p>Error: ${errorMessage}</p>`,
    );
  } catch (error) {
    logger.warn({ err: String(error) }, 'sendExecutionFailureAlert failed');
  }
}
