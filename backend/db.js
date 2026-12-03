import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';

const schemaPath = fileURLToPath(new URL('./schema.sql', import.meta.url));

export function createPool(connectionString = process.env.DATABASE_URL) {
    if (!connectionString) throw new Error('Configure DATABASE_URL for PostgreSQL.');
    return new Pool({
        connectionString,
        max: Number(process.env.PG_POOL_MAX ?? 10),
        connectionTimeoutMillis: 5000,
        idleTimeoutMillis: 30000,
        application_name: 'opsflow-node-api',
    });
}

export async function initializeDatabase(pool, { seedDevelopmentData = false } = {}) {
    const schema = await readFile(schemaPath, 'utf8');
    for (const statement of schema
        .split(';')
        .map((part) => part.trim())
        .filter(Boolean)) {
        await pool.query(statement);
    }
    if (!seedDevelopmentData) return;
    const { rows } = await pool.query('SELECT 1 FROM "Users" LIMIT 1');
    if (rows.length) return;
    const accounts = [
        ['Employee User', 'employee@example.com', 1],
        ['Manager User', 'manager@example.com', 2],
        ['Admin User', 'admin@example.com', 3],
    ];
    const passwordHash = await bcrypt.hash('Password123!', 12);
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        for (const [name, email, role] of accounts) {
            await client.query(
                'INSERT INTO "Users" ("Id","Name","Email","PasswordHash","Role","CreatedAt","UpdatedAt") VALUES (gen_random_uuid(),$1,$2,$3,$4,NOW(),NOW()) ON CONFLICT ("Email") DO NOTHING',
                [name, email, passwordHash, role],
            );
        }
        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}
