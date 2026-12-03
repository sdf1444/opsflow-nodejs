import { createServer } from 'node:http';
import { createApp } from './app.js';
import { createPool, initializeDatabase } from './db.js';

const pool = createPool();
const app = createApp({ pool });
const server = createServer(app);
const port = Number(process.env.PORT ?? 8080);

try {
    await initializeDatabase(pool, {
        seedDevelopmentData: process.env.NODE_ENV === 'development' && process.env.SEED_DEVELOPMENT_DATA === 'true',
    });
    server.listen(port, '0.0.0.0', () => console.log(`OpsFlow API listening on ${port}`));
} catch (error) {
    console.error('OpsFlow API startup failed', error);
    await pool.end();
    process.exitCode = 1;
}

for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
        server.close(async () => {
            await pool.end();
            process.exit(0);
        });
        setTimeout(() => process.exit(1), 10000).unref();
    });
}
