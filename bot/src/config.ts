import * as dotenv from 'dotenv';
dotenv.config();

export const config = {
  openwa: {
    apiUrl: process.env.OPENWA_API_URL || 'http://localhost:2785',
    apiKey: process.env.OPENWA_API_KEY || '',
    sessionId: process.env.OPENWA_SESSION_ID || 'default',
  },
  nvidia: {
    apiKey: process.env.NVIDIA_API_KEY || '',
  },
  bot: {
    port: parseInt(process.env.BOT_PORT || '3000', 10),
    webhookSecret: process.env.BOT_WEBHOOK_SECRET || '',
    name: process.env.BOT_NAME || 'Assistant WhatsApp',
    language: process.env.BOT_LANGUAGE || 'fr',
    systemPrompt: process.env.BOT_SYSTEM_PROMPT ||
      'Tu es un assistant WhatsApp intelligent et serviable. Tu réponds toujours en français de manière concise et amicale.',
    rateLimitMs: parseInt(process.env.BOT_RATE_LIMIT_MS || '2000', 10),
    historySize: parseInt(process.env.BOT_HISTORY_SIZE || '20', 10),
    replyInGroups: process.env.BOT_REPLY_IN_GROUPS === 'true',
  },
};

export function validateConfig(): void {
  const errors: string[] = [];
  if (!config.openwa.apiKey) errors.push('OPENWA_API_KEY manquant');
  if (!config.nvidia.apiKey) errors.push('NVIDIA_API_KEY manquant');
  if (errors.length > 0) {
    console.error('Erreurs de configuration :');
    errors.forEach(e => console.error(`  - ${e}`));
    console.error('\nCopiez .env.example vers .env et remplissez les valeurs.');
    process.exit(1);
  }
}
