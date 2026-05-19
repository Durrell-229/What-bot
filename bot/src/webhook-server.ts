import express, { Request, Response } from 'express';
import * as crypto from 'crypto';
import { config } from './config';
import { OpenWAClient, IncomingMessage } from './openwa-client';
import { AIEngine } from './ai-engine';
import { ConversationHistory } from './conversation-history';
import { GroupManager } from './group-manager';
import { RateLimiter } from './rate-limiter';
import { commands, findCommand, extractArgs } from './commands';

export class WebhookServer {
  private app = express();
  private client: OpenWAClient;
  private ai: AIEngine;
  private history: ConversationHistory;
  private groups: GroupManager;
  private limiter: RateLimiter;

  constructor() {
    this.client = new OpenWAClient();
    this.ai = new AIEngine();
    this.history = new ConversationHistory();
    this.groups = new GroupManager(this.client);
    this.limiter = new RateLimiter();

    this.app.use(express.json({ limit: '5mb' }));
    this.app.post('/webhook', this.handleWebhook.bind(this));
    this.app.get('/webhook', (_req: Request, res: Response) => {
      res.json({ status: 'ok', bot: config.bot.name });
    });
    this.app.get('/health', (_req: Request, res: Response) => {
      res.json({
        status: 'ok',
        bot: config.bot.name,
        conversations: this.history.size(),
        timestamp: new Date().toISOString(),
      });
    });
  }

  private verifySignature(req: Request): boolean {
    if (!config.bot.webhookSecret) return true;
    const sig = req.headers['x-webhook-signature'] as string;
    if (!sig) return false;
    const expected = crypto
      .createHmac('sha256', config.bot.webhookSecret)
      .update(JSON.stringify(req.body))
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(`sha256=${expected}`));
  }

  private async handleWebhook(req: Request, res: Response): Promise<void> {
    if (!this.verifySignature(req)) {
      res.status(401).json({ error: 'Signature invalide' });
      return;
    }

    res.status(200).json({ received: true });

    const body = req.body as { event?: string; data?: Record<string, unknown> };
    const event = body.event || '';

    console.log(`📨 Événement reçu : ${event}`);

    try {
      if (event === 'message.received') {
        await this.handleMessage(body.data ?? body as Record<string, unknown>);
      } else if (event === 'group.join') {
        const groupEvent = this.groups.extractGroupEvent(body.data ?? {});
        if (groupEvent) await this.groups.handleMemberJoin(groupEvent);
      } else if (event === 'group.leave') {
        const groupEvent = this.groups.extractGroupEvent(body.data ?? {});
        if (groupEvent) await this.groups.handleMemberLeave(groupEvent);
      } else if (event === 'session.ready') {
        console.log('✅ Session WhatsApp connectée et prête !');
      }
    } catch (err) {
      console.error('Erreur traitement webhook :', err);
    }
  }

  private extractMessage(data: Record<string, unknown>): IncomingMessage | null {
    try {
      const d = (data.message ?? data) as Record<string, unknown>;
      const from = (d.from ?? d.author ?? '') as string;
      const body = (d.body ?? d.text ?? '') as string;
      const id = (d.id ?? d.messageId ?? '') as string;
      if (!from || !body) return null;

      const isGroup = from.includes('@g.us') || String(d.isGroup) === 'true';

      return {
        id: String(id),
        from,
        to: String(d.to ?? ''),
        body,
        type: String(d.type ?? 'chat'),
        isGroup,
        groupId: isGroup ? from : undefined,
        author: (d.author ?? from) as string,
        timestamp: Number(d.timestamp ?? Date.now()),
        quotedMsg: d.quotedMsg as IncomingMessage['quotedMsg'] | undefined,
      };
    } catch {
      return null;
    }
  }

  private async handleMessage(data: Record<string, unknown>): Promise<void> {
    const msg = this.extractMessage(data);
    if (!msg) {
      console.warn('⚠️  Message non parsable, ignoré.');
      return;
    }

    // Ignorer les messages vides ou médias sans texte
    if (!msg.body.trim()) return;

    // Ignorer les messages de groupes si désactivé
    if (msg.isGroup && !config.bot.replyInGroups) {
      // Traiter quand même les commandes dans les groupes
      const cmd = findCommand(msg.body);
      if (!cmd) return;
    }

    const contactId = msg.from;
    console.log(`💬 [${msg.isGroup ? 'Groupe' : 'Privé'}] ${contactId}: ${msg.body.substring(0, 60)}...`);

    // Vérification du rate limit
    if (!this.limiter.canReply(contactId)) {
      console.log(`⏳ Rate limit actif pour ${contactId}, message ignoré.`);
      return;
    }

    // Détection de commande
    const cmd = findCommand(msg.body);
    if (cmd) {
      const args = extractArgs(msg.body, cmd.trigger);
      console.log(`🔧 Commande détectée : ${cmd.trigger}`);
      await cmd.handler(msg, args, this.client, this.history);
      this.limiter.mark(contactId);
      return;
    }

    // Réponse IA
    try {
      await this.client.sendTyping(contactId);

      let contextExtra = '';
      if (msg.isGroup) {
        const groupInfo = await this.client.getGroupInfo(msg.groupId!);
        if (groupInfo) {
          contextExtra = `Tu réponds dans le groupe "${groupInfo.name}" avec ${groupInfo.participants.length} membres.`;
        }
      }

      if (msg.quotedMsg) {
        contextExtra += `\nContexte : l'utilisateur répond à un message précédent : "${msg.quotedMsg.body}"`;
      }

      const reply = await this.ai.generateReply(contactId, msg.body, this.history, contextExtra || undefined);
      await this.client.sendMessage(contactId, reply);
      this.limiter.mark(contactId);

      console.log(`✅ Réponse IA envoyée à ${contactId}`);
    } catch (err) {
      console.error('Erreur génération IA :', err);
      await this.client.sendMessage(contactId, '❌ Désolé, une erreur est survenue. Réessayez dans un instant.');
    }
  }

  start(): void {
    this.app.listen(config.bot.port, () => {
      console.log(`\n🚀 Bot WhatsApp Intelligent démarré`);
      console.log(`   Port        : ${config.bot.port}`);
      console.log(`   Webhook URL : http://localhost:${config.bot.port}/webhook`);
      console.log(`   Health      : http://localhost:${config.bot.port}/health`);
      console.log(`   OpenWA API  : ${config.openwa.apiUrl}`);
      console.log(`   Session     : ${config.openwa.sessionId}`);
      console.log(`\n📋 Commandes disponibles :`);
      commands.forEach(c => console.log(`   ${c.trigger.padEnd(12)} - ${c.description}`));
      console.log('');
    });
  }
}
