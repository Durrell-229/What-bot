import axios, { AxiosInstance } from 'axios';
import { config } from './config';

export interface IncomingMessage {
  id: string;
  from: string;
  to: string;
  body: string;
  type: string;
  isGroup: boolean;
  groupId?: string;
  author?: string;
  timestamp: number;
  quotedMsg?: { body: string; from: string };
}

export interface GroupParticipant {
  id: string;
  isAdmin: boolean;
}

export interface GroupInfo {
  id: string;
  name: string;
  description?: string;
  participants: GroupParticipant[];
}

export class OpenWAClient {
  private http: AxiosInstance;
  private sessionId: string;

  constructor() {
    this.sessionId = config.openwa.sessionId;
    this.http = axios.create({
      baseURL: config.openwa.apiUrl,
      headers: {
        'X-API-Key': config.openwa.apiKey,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  async sendMessage(to: string, message: string): Promise<void> {
    await this.http.post(`/sessions/${this.sessionId}/messages/send`, {
      to,
      message,
    });
  }

  async sendReply(to: string, message: string, quotedMsgId: string): Promise<void> {
    await this.http.post(`/sessions/${this.sessionId}/messages/send`, {
      to,
      message,
      quotedMessageId: quotedMsgId,
    });
  }

  async sendTyping(to: string): Promise<void> {
    try {
      await this.http.post(`/sessions/${this.sessionId}/messages/typing`, { to, duration: 2000 });
    } catch {
      // Certaines versions ne supportent pas le typing indicator
    }
  }

  async getGroupInfo(groupId: string): Promise<GroupInfo | null> {
    try {
      const res = await this.http.get(`/sessions/${this.sessionId}/groups/${groupId}`);
      return res.data?.data ?? res.data ?? null;
    } catch {
      return null;
    }
  }

  async registerWebhook(botWebhookUrl: string): Promise<void> {
    const events = [
      'message.received',
      'group.join',
      'group.leave',
      'session.ready',
    ];
    await this.http.post(`/sessions/${this.sessionId}/webhooks`, {
      url: botWebhookUrl,
      events,
      secret: config.bot.webhookSecret || undefined,
    });
    console.log(`✅ Webhook enregistré : ${botWebhookUrl}`);
  }

  async isSessionReady(): Promise<boolean> {
    try {
      const res = await this.http.get(`/sessions/${this.sessionId}`);
      const status = res.data?.data?.status ?? res.data?.status;
      return status === 'CONNECTED' || status === 'READY';
    } catch {
      return false;
    }
  }
}
