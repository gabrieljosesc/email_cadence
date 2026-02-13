import type { MockEmailResult } from '@repo/shared';

export async function sendEmail(params: {
  subject: string;
  body: string;
  contactEmail: string;
}): Promise<MockEmailResult> {
  console.log('Mock email:', params);
  return {
    success: true,
    messageId: `mock-${Date.now()}`,
    timestamp: Date.now(),
  };
}
