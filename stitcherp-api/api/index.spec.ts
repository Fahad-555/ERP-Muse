import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

// No live database in this environment: stub PrismaService so the app can
// boot; /api/health does not touch the database (same approach as
// test/app.e2e-spec.ts).
vi.mock('../src/prisma/prisma.service.js', () => ({
  PrismaService: class MockPrismaService {
    async onModuleInit(): Promise<void> {}
    async onModuleDestroy(): Promise<void> {}
  },
}));

// The serverless handler itself (src/serverless.ts). api/index.ts is a thin
// re-export of the compiled dist/serverless.js — what Vercel actually runs —
// so this test exercises the same code Vercel will run, via source.
import handler from '../src/serverless.js';

describe('Vercel serverless entry (src/serverless.ts)', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    server = createServer((req, res) => {
      void handler(req, res);
    });
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  it('GET /api/health returns { status: "ok" } through the handler', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('unknown /api route returns 404 (Nest routing, not a bare 500)', async () => {
    const res = await fetch(`${baseUrl}/api/no-such-route`);
    expect(res.status).toBe(404);
  });
});
