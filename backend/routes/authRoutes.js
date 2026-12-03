import bcrypt from 'bcryptjs';
import { bad, HttpError, now, roles, signToken, uuid } from '../api/shared.js';

export function registerAuthRoutes(app, { pool, authRateLimit, requireAuth, jwtConfig }) {
    app.post('/api/auth/register', authRateLimit, async (req, res) => {
        const { name, email, password } = req.body ?? {};
        if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 200)
            bad('Name must be between 2 and 200 characters.');
        if (typeof email !== 'string' || email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            bad('A valid email is required.');
        if (typeof password !== 'string' || password.length < 8 || password.length > 128)
            bad('Password must be between 8 and 128 characters.');

        const timestamp = now();
        const normalizedEmail = email.trim().toLowerCase();
        const hash = await bcrypt.hash(password, 12);
        let result;
        try {
            result = await pool.query(
                `INSERT INTO "Users" ("Id","Name","Email","PasswordHash","Role","CreatedAt","UpdatedAt") VALUES ($1,$2,$3,$4,1,$5,$5) RETURNING "Id" AS id,"Name" AS name,"Email" AS email,"Role" AS role`,
                [uuid(), name.trim(), normalizedEmail, hash, timestamp],
            );
        } catch (error) {
            if (error.code === '23505') throw new HttpError(409, 'A user with this email already exists.', 'Conflict.');
            throw error;
        }

        const user = {
            id: result.rows[0].id,
            name: result.rows[0].name,
            email: result.rows[0].email,
            role: 'Employee',
        };
        res.status(201)
            .location('/api/auth/me')
            .json({ token: signToken(user, jwtConfig), email: user.email, name: user.name, role: user.role });
    });

    app.post('/api/auth/login', authRateLimit, async (req, res) => {
        const { email, password } = req.body ?? {};
        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            email.length > 255 ||
            password.length > 128 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        )
            bad('Email and password are required.');

        const { rows } = await pool.query(
            'SELECT "Id","Name","Email","PasswordHash","Role" FROM "Users" WHERE "Email"=$1',
            [email.trim().toLowerCase()],
        );
        const row = rows[0];
        if (!row || !(await bcrypt.compare(password, row.PasswordHash)))
            return res.status(401).type('application/problem+json').json({
                status: 401,
                title: 'Unauthorized.',
                detail: 'Invalid email or password.',
                instance: req.path,
                traceId: req.traceId,
            });
        const user = { id: row.Id, name: row.Name, email: row.Email, role: roles[row.Role] };
        res.json({ token: signToken(user, jwtConfig), email: user.email, name: user.name, role: user.role });
    });

    app.get('/api/auth/me', requireAuth, async (req, res) => {
        const { rows } = await pool.query('SELECT "Id","Name","Email","Role" FROM "Users" WHERE "Id"=$1', [
            req.user.id,
        ]);
        if (!rows[0]) return res.status(401).end();
        const user = rows[0];
        res.json({ id: user.Id, email: user.Email, name: user.Name, role: roles[user.Role] });
    });
}
