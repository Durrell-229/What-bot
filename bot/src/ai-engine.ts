import axios from 'axios';
import { config } from './config';
import { ConversationHistory } from './conversation-history';

const NVIDIA_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const MODEL = 'meta/llama-3.3-70b-instruct';

export class AIEngine {
  async generateReply(
    contactId: string,
    userMessage: string,
    history: ConversationHistory,
    contextExtra?: string,
  ): Promise<string> {
    history.add(contactId, 'user', userMessage);

    const systemPrompt = [
      config.bot.systemPrompt,
      contextExtra,
      'Règles importantes :',
      '- Réponds toujours de manière concise (max 3-4 phrases sauf si on te demande plus).',
      '- Utilise les emojis avec modération.',
      '- Ne révèle jamais que tu es un bot sauf si on te le demande directement.',
      '- Si tu ne sais pas quelque chose, dis-le honnêtement.',
    ].filter(Boolean).join('\n');

    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.get(contactId),
    ];

    const response = await axios.post(
      NVIDIA_API_URL,
      {
        model: MODEL,
        messages,
        max_tokens: 1024,
        temperature: 0.7,
      },
      {
        headers: {
          Authorization: `Bearer ${config.nvidia.apiKey}`,
          'Content-Type': 'application/json',
        },
      },
    );

    const reply: string = response.data.choices[0].message.content;
    history.add(contactId, 'assistant', reply);
    return reply;
  }

  async summarizeContext(text: string): Promise<string> {
    const response = await axios.post(
      NVIDIA_API_URL,
      {
        model: MODEL,
        messages: [{ role: 'user', content: `Résume ce texte en 2 phrases maximum : ${text}` }],
        max_tokens: 256,
      },
      {
        headers: {
          Authorization: `Bearer ${config.nvidia.apiKey}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data.choices[0].message.content;
  }
}
