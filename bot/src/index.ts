import { validateConfig } from './config';
import { WebhookServer } from './webhook-server';

validateConfig();

const server = new WebhookServer();
server.start();
