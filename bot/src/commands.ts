import { OpenWAClient, IncomingMessage } from './openwa-client';
import { ConversationHistory } from './conversation-history';
import { config } from './config';

export interface Command {
  trigger: string;
  description: string;
  handler: (msg: IncomingMessage, args: string[], client: OpenWAClient, history: ConversationHistory) => Promise<void>;
}

export const commands: Command[] = [
  {
    trigger: '!aide',
    description: 'Affiche la liste des commandes disponibles',
    handler: async (msg, _args, client) => {
      const lines = [
        `*Commandes disponibles pour ${config.bot.name}:*`,
        '',
        ...commands.map(c => `• *${c.trigger}* - ${c.description}`),
        '',
        '_Vous pouvez aussi m\'écrire directement pour discuter avec l\'IA !_',
      ];
      await client.sendMessage(msg.from, lines.join('\n'));
    },
  },
  {
    trigger: '!reset',
    description: 'Efface votre historique de conversation avec le bot',
    handler: async (msg, _args, client, history) => {
      history.clear(msg.from);
      await client.sendMessage(msg.from, '🔄 Votre historique de conversation a été réinitialisé. Nouvelle conversation !');
    },
  },
  {
    trigger: '!info',
    description: 'Informations sur le bot',
    handler: async (msg, _args, client) => {
      const info = [
        `🤖 *${config.bot.name}*`,
        '',
        '• Propulsé par Claude AI (Anthropic)',
        '• Géré par OpenWA',
        `• Langue : ${config.bot.language}`,
        `• Réponses dans les groupes : ${config.bot.replyInGroups ? 'Activées' : 'Désactivées'}`,
        '',
        'Tapez *!aide* pour voir toutes les commandes.',
      ].join('\n');
      await client.sendMessage(msg.from, info);
    },
  },
  {
    trigger: '!ping',
    description: 'Vérifie que le bot est actif',
    handler: async (msg, _args, client) => {
      await client.sendMessage(msg.from, '🟢 Pong ! Je suis actif et prêt.');
    },
  },
  {
    trigger: '!histoire',
    description: 'Affiche le nombre de messages dans votre historique',
    handler: async (msg, _args, client, history) => {
      const count = history.get(msg.from).length;
      await client.sendMessage(msg.from, `📝 Votre historique contient *${count}* messages mémorisés.`);
    },
  },
];

export function findCommand(text: string): Command | null {
  const lower = text.trim().toLowerCase();
  return commands.find(c => lower.startsWith(c.trigger)) ?? null;
}

export function extractArgs(text: string, trigger: string): string[] {
  const rest = text.trim().slice(trigger.length).trim();
  return rest ? rest.split(/\s+/) : [];
}
