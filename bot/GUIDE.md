# Bot WhatsApp Intelligent - Guide de démarrage

## Architecture

```
OpenWA (API WhatsApp)  ←→  Bot (Express + Claude AI)
      ↓                              ↓
  WhatsApp                    Anthropic Claude
```

Le bot reçoit les messages via **webhook** d'OpenWA, les traite avec **Claude AI**, et renvoie les réponses via l'API REST d'OpenWA.

---

## Installation

### Étape 1 : Démarrer OpenWA

```bash
# Depuis le dossier racine /root/openwa
npm install
npm run dev
```

Puis ouvrez le dashboard : http://localhost:2886
- Créez une session WhatsApp
- Scannez le QR code avec votre téléphone

### Étape 2 : Configurer le bot

```bash
cd bot
node scripts/setup.js
```

Le script vous posera des questions et créera le fichier `.env`.

**Informations nécessaires :**
- URL API OpenWA : `http://localhost:2785`
- Clé API OpenWA : trouvez-la dans le dashboard sous "API Keys"
- ID Session : le nom de votre session créée
- Clé API Anthropic : https://console.anthropic.com/

### Étape 3 : Enregistrer le webhook

Dans le dashboard OpenWA (ou via l'API) :
```
POST http://localhost:2785/sessions/{session-id}/webhooks
{
  "url": "http://localhost:3000/webhook",
  "events": ["message.received", "group.join", "group.leave", "session.ready"]
}
```

### Étape 4 : Démarrer le bot

```bash
# Mode développement (avec rechargement automatique)
npm run dev

# Mode production
npm run build && npm start
```

---

## Commandes disponibles

| Commande    | Description                                |
|-------------|--------------------------------------------|
| `!aide`     | Liste toutes les commandes                 |
| `!ping`     | Vérifie que le bot est actif               |
| `!info`     | Informations sur le bot                    |
| `!reset`    | Efface l'historique de conversation        |
| `!histoire` | Nombre de messages mémorisés               |

---

## Ajouter une commande personnalisée

Éditez `src/commands.ts` et ajoutez votre commande dans le tableau :

```typescript
{
  trigger: '!prix',
  description: 'Affiche les tarifs',
  handler: async (msg, args, client) => {
    await client.sendMessage(msg.from, '💰 Nos tarifs : ...');
  },
},
```

---

## Personnaliser la personnalité du bot

Modifiez `BOT_SYSTEM_PROMPT` dans votre `.env` :

```env
BOT_SYSTEM_PROMPT=Tu es Sarah, l'assistante virtuelle de la société XYZ. Tu réponds toujours en français de manière professionnelle. Tu connais nos produits et aides les clients.
```

---

## Variables d'environnement

| Variable              | Description                                    | Défaut |
|-----------------------|------------------------------------------------|--------|
| `OPENWA_API_URL`      | URL de l'API OpenWA                            | `http://localhost:2785` |
| `OPENWA_API_KEY`      | Clé API OpenWA                                 | requis |
| `OPENWA_SESSION_ID`   | ID de session WhatsApp                         | `default` |
| `ANTHROPIC_API_KEY`   | Clé API Anthropic                              | requis |
| `BOT_PORT`            | Port du serveur webhook                        | `3000` |
| `BOT_WEBHOOK_SECRET`  | Secret HMAC pour valider les webhooks          | optionnel |
| `BOT_NAME`            | Nom affiché du bot                             | `Assistant WhatsApp` |
| `BOT_SYSTEM_PROMPT`   | Instructions de personnalité pour Claude       | défaut |
| `BOT_RATE_LIMIT_MS`   | Délai minimum entre réponses (ms)              | `2000` |
| `BOT_HISTORY_SIZE`    | Nb de messages mémorisés par contact           | `20` |
| `BOT_REPLY_IN_GROUPS` | Activer les réponses dans les groupes          | `false` |

---

## Health Check

```
GET http://localhost:3000/health
```

Réponse :
```json
{
  "status": "ok",
  "bot": "Assistant WhatsApp",
  "conversations": 5,
  "timestamp": "2026-05-19T10:00:00Z"
}
```
