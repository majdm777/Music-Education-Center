import 'reflect-metadata';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from './app.setup';

type RequestHandler = (req: IncomingMessage, res: ServerResponse) => void | Promise<void>;

let cachedHandler: Promise<RequestHandler> | undefined;

async function bootstrap(): Promise<RequestHandler> {
  const { app } = await createApiApp();
  await app.init();
  return app.getHttpAdapter().getInstance() as RequestHandler;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  cachedHandler ??= bootstrap().catch((error) => {
    // Allow the next cold start to retry after a bootstrap failure.
    cachedHandler = undefined;
    throw error;
  });

  const app = await cachedHandler;
  return app(req, res);
}
