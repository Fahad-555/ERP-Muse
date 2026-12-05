// Vercel serves this file as the single serverless function. It re-exports the
// compiled Nest handler (built by `nest build` into ../dist) so that Vercel's
// esbuild bundler doesn't have to compile the decorator-heavy Nest source:
// esbuild does not emit TypeScript's `emitDecoratorMetadata`, which NestJS
// dependency injection relies on. vercel.json rewrites every /api/*
// request here; Nest's router handles the path.
export { default } from '../dist/serverless.js';
