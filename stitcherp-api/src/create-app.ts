import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';

/**
 * Shared Nest bootstrap for the long-running server (src/main.ts) and the
 * Vercel serverless entry (api/index.ts), so both environments get the
 * same global prefix, CORS and validation pipes.
 *
 * CORS: the browser frontend origin comes from FRONTEND_URL when set
 * (production: the deployed Vercel frontend URL); otherwise the local Vite
 * dev server origin is allowed.
 */
export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.setGlobalPrefix('api');
  app.use((_req: any, res: any, next: any) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Strict-Transport-Security','max-age=31536000; includeSubDomains');
    res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
    next();
  });
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  return app;
}
