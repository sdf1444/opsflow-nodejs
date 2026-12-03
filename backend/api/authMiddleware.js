import { HttpError, verifyToken } from './shared.js';

export function createAuthMiddleware(jwtConfig) {
    const authWindows = new Map();
    const authRateLimit = (req, res, next) => {
        const key = req.ip ?? req.socket.remoteAddress ?? 'unknown';
        const timestamp = Date.now();
        let window = authWindows.get(key);
        if (!window || timestamp - window.start >= 60_000) {
            window = { start: timestamp, count: 0 };
            authWindows.set(key, window);
        }
        window.count += 1;
        if (window.count > 10)
            return res.status(429).type('application/problem+json').json({
                status: 429,
                title: 'Too many requests.',
                detail: 'Authentication rate limit exceeded.',
                instance: req.path,
                traceId: req.traceId,
            });
        next();
    };

    const requireAuth = (req, res, next) => {
        try {
            const match = /^Bearer\s+(.+)$/i.exec(req.get('authorization') ?? '');
            if (!match) return res.status(401).json({ title: 'Unauthorized.' });
            req.user = verifyToken(match[1], jwtConfig);
            next();
        } catch {
            return res.status(401).json({ title: 'Unauthorized.' });
        }
    };
    const requireRoles =
        (...allowed) =>
        (req, _res, next) =>
            allowed.includes(req.user.role) ? next() : next(new HttpError(403, 'Forbidden.', 'Forbidden.'));

    return { authRateLimit, requireAuth, requireRoles };
}
