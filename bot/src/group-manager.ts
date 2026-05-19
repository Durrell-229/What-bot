import { OpenWAClient } from './openwa-client';
import { config } from './config';

export interface GroupJoinEvent {
  groupId: string;
  groupName: string;
  participantId: string;
  participantName?: string;
}

export interface GroupLeaveEvent {
  groupId: string;
  groupName: string;
  participantId: string;
  participantName?: string;
}

export class GroupManager {
  constructor(private client: OpenWAClient) {}

  async handleMemberJoin(event: GroupJoinEvent): Promise<void> {
    const name = event.participantName || event.participantId.split('@')[0];
    const welcomeMsg = [
      `👋 Bienvenue *${name}* dans le groupe *${event.groupName}* !`,
      '',
      `Je suis ${config.bot.name}, l'assistant du groupe. Tapez *!aide* pour voir ce que je peux faire.`,
      '',
      'N\'hésitez pas à poser vos questions, je suis là pour vous aider ! 😊',
    ].join('\n');

    await this.client.sendMessage(event.groupId, welcomeMsg);
    console.log(`👋 Accueil envoyé pour ${name} dans ${event.groupName}`);
  }

  async handleMemberLeave(event: GroupLeaveEvent): Promise<void> {
    const name = event.participantName || event.participantId.split('@')[0];
    const farewell = `👋 *${name}* a quitté le groupe. Bonne continuation !`;
    await this.client.sendMessage(event.groupId, farewell);
    console.log(`👋 Au revoir envoyé pour ${name} dans ${event.groupName}`);
  }

  extractGroupEvent(payload: Record<string, unknown>): GroupJoinEvent | GroupLeaveEvent | null {
    try {
      const data = (payload.data ?? payload) as Record<string, unknown>;
      const groupId = (data.groupId ?? data.chatId ?? data.id) as string;
      const groupName = (data.groupName ?? data.name ?? 'Groupe') as string;
      const participant = (data.participant ?? data.participantId ?? '') as string;
      if (!groupId || !participant) return null;
      return { groupId, groupName, participantId: participant };
    } catch {
      return null;
    }
  }
}
