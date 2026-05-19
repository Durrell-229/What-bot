import { config } from './config';

export interface MessageParam {
  role: 'user' | 'assistant';
  content: string;
}

export class ConversationHistory {
  private histories = new Map<string, MessageParam[]>();

  add(contactId: string, role: 'user' | 'assistant', content: string): void {
    if (!this.histories.has(contactId)) {
      this.histories.set(contactId, []);
    }
    const history = this.histories.get(contactId)!;
    history.push({ role, content });

    // Limite la taille de l'historique
    const maxSize = config.bot.historySize * 2;
    if (history.length > maxSize) {
      history.splice(0, history.length - maxSize);
    }
  }

  get(contactId: string): MessageParam[] {
    return this.histories.get(contactId) ?? [];
  }

  clear(contactId: string): void {
    this.histories.delete(contactId);
  }

  size(): number {
    return this.histories.size;
  }
}
