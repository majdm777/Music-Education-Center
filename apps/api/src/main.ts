import 'reflect-metadata';
import { createApiApp } from './app.setup';

async function bootstrap() {
  const { app, env } = await createApiApp();

  await app.listen(env.API_PORT);
  console.log(`API listening on http://localhost:${env.API_PORT}/api`);
}

bootstrap().catch((error) => {
  console.error('Failed to start API', error);
  process.exit(1);
});
