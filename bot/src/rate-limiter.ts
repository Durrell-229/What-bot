import { config } from './config';

export class RateLimiter {
  private lastReply = new Map<string, number>();

  canReply(contactId: string): boolean {
    const last = this.lastReply.get(contactId) ?? 0;
    return Date.now() - last >= config.bot.rateLimitMs;
  }

  mark(contactId: string): void {
    this.lastReply.set(contactId, Date.now());
  }
}
