/**
 * Serverless handler for the StitchERP API (compiled by `nest build` into
 * dist/serverless.js; re-exported by api/index.ts for Vercel).
 *
 * The Nest application is created once per warm function instance and
 * cached; the underlying Express app then handles the request directly,
 * so no extra serverless-adapter dependency is needed.
 *
 * IMPORTANT: this file must be imported from the COMPILED dist/ output,
 * never from raw TypeScript source. Vercel bundles functions with esbuild,
 * which does not emit TypeScript's `emitDecoratorMetadata`, and NestJS
 * dependency injection relies on that metadata — importing src/ would
 * boot the app with every injected service `undefined`. `nest build`
 * (SWC) emits the metadata, so dist/serverless.js is safe to run.
 */
import 'reflect-metadata';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { createApp } from './create-app.js';

let appPromise: Promise<INestApplication> | null = null;

function getApp(): Promise<INestApplication> {
  if (!appPromise) {
    appPromise = (async () => {
      const app = await createApp();
      // Initialise without listening: the serverless host owns the HTTP server.
      await app.init();
      return app;
    })();
  }
  return appPromise;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const app = await getApp();
  const server = app.getHttpAdapter().getInstance() as (
    req: IncomingMessage,
    res: ServerResponse,
  ) => void;
  server(req, res);
}
