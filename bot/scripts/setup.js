#!/usr/bin/env node
/**
 * Script d'initialisation interactif du bot WhatsApp Intelligent
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise(resolve => rl.question(q, resolve));

async function main() {
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║   Configuration du Bot WhatsApp Intelligent      ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  console.log('Ce script va créer votre fichier .env de configuration.\n');

  const openwaUrl = await ask('URL de l\'API OpenWA [http://localhost:2785] : ') || 'http://localhost:2785';
  const openwaKey = await ask('Clé API OpenWA (X-API-Key) : ');
  const sessionId = await ask('ID de session WhatsApp [default] : ') || 'default';
  const anthropicKey = await ask('Clé API Anthropic (Claude) : ');
  const botName = await ask('Nom du bot [Assistant WhatsApp] : ') || 'Assistant WhatsApp';
  const botPort = await ask('Port du serveur webhook [3000] : ') || '3000';
  const replyGroups = await ask('Répondre dans les groupes ? (o/N) : ');
  const systemPrompt = await ask(
    'Personnalité du bot [Tu es un assistant WhatsApp intelligent et serviable. Tu réponds en français.] : '
  ) || 'Tu es un assistant WhatsApp intelligent et serviable. Tu réponds toujours en français de manière concise et amicale.';

  const webhookSecret = Math.random().toString(36).substring(2, 18);

  const envContent = `# Bot WhatsApp Intelligent - Configuration auto-générée le ${new Date().toISOString()}

# --- OpenWA API ---
OPENWA_API_URL=${openwaUrl}
OPENWA_API_KEY=${openwaKey}
OPENWA_SESSION_ID=${sessionId}

# --- Claude AI (Anthropic) ---
ANTHROPIC_API_KEY=${anthropicKey}

# --- Bot Webhook Server ---
BOT_PORT=${botPort}
BOT_WEBHOOK_SECRET=${webhookSecret}

# --- Personnalité du Bot ---
BOT_NAME=${botName}
BOT_LANGUAGE=fr
BOT_SYSTEM_PROMPT=${systemPrompt}

# --- Limites ---
BOT_RATE_LIMIT_MS=2000
BOT_HISTORY_SIZE=20
BOT_REPLY_IN_GROUPS=${replyGroups.toLowerCase() === 'o' ? 'true' : 'false'}
`;

  const envPath = path.join(__dirname, '..', '.env');
  fs.writeFileSync(envPath, envContent);

  console.log('\n✅ Fichier .env créé avec succès !');
  console.log(`\n📌 IMPORTANT - Enregistrez ce webhook dans OpenWA :`);
  console.log(`   URL Webhook : http://VOTRE_IP:${botPort}/webhook`);
  console.log(`\n🚀 Pour démarrer le bot :`);
  console.log('   npm run dev    (mode développement)');
  console.log('   npm run build && npm start    (mode production)');

  rl.close();
}

main().catch(err => {
  console.error('Erreur :', err.message);
  process.exit(1);
});
