import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { createAuthMiddleware } from './api/authMiddleware.js';
import { HttpError } from './api/shared.js';
import { registerAuthRoutes } from './routes/authRoutes.js';
import { registerDashboardRoutes } from './routes/dashboardRoutes.js';
import { registerRequestRoutes } from './routes/requestRoutes.js';

const requestIdParameter = {
    name: 'id',
    in: 'path',
    required: true,
    schema: { type: 'string', format: 'uuid' },
};

const apiSpec = {
    openapi: '3.0.3',
    info: { title: 'OpsFlow API', version: 'v1' },
    servers: [{ url: '/' }],
    components: {
        securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
        parameters: { requestId: requestIdParameter },
    },
    security: [{ bearerAuth: [] }],
    paths: {
        '/health/live': {
            get: {
                security: [],
                summary: 'Liveness probe',
                responses: { 200: { description: 'API process is live' } },
            },
        },
        '/health/ready': {
            get: {
                security: [],
                summary: 'Readiness probe',
                responses: {
                    200: { description: 'Database is reachable' },
                    503: { description: 'Database is unavailable' },
                },
            },
        },
        '/api/auth/register': {
            post: {
                security: [],
                summary: 'Register an employee account',
                responses: {
                    201: { description: 'Account created' },
                    400: { description: 'Validation failed' },
                    409: { description: 'Email already exists' },
                },
            },
        },
        '/api/auth/login': {
            post: {
                security: [],
                summary: 'Log in',
                responses: { 200: { description: 'JWT issued' }, 401: { description: 'Invalid credentials' } },
            },
        },
        '/api/auth/me': {
            get: {
                summary: 'Get the signed-in user',
                responses: { 200: { description: 'Current user' }, 401: { description: 'Unauthorized' } },
            },
        },
        '/api/requests': {
            get: {
                summary: 'List visible requests',
                parameters: [
                    { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
                    { in: 'query', name: 'pageSize', schema: { type: 'integer', default: 10, maximum: 100 } },
                    { in: 'query', name: 'search', schema: { type: 'string' } },
                    { in: 'query', name: 'status', schema: { type: 'string' } },
                    { in: 'query', name: 'category', schema: { type: 'string' } },
                    {
                        in: 'query',
                        name: 'sortBy',
                        schema: { type: 'string', enum: ['updatedAt', 'createdAt', 'title', 'status'] },
                    },
                    { in: 'query', name: 'sortDirection', schema: { type: 'string', enum: ['asc', 'desc'] } },
                ],
                responses: { 200: { description: 'Paged request list' } },
            },
            post: {
                summary: 'Create an employee request',
                responses: {
                    201: { description: 'Request created' },
                    403: { description: 'Employee role required' },
                },
            },
        },
        '/api/requests/pending': {
            get: {
                summary: 'List pending requests for review',
                responses: {
                    200: { description: 'Pending requests' },
                    403: { description: 'Manager or admin role required' },
                },
            },
        },
        '/api/requests/{id}': {
            get: {
                parameters: [{ $ref: '#/components/parameters/requestId' }],
                summary: 'Get request details',
                responses: {
                    200: { description: 'Request details' },
                    403: { description: 'Not visible to this user' },
                    404: { description: 'Request not found' },
                },
            },
            put: {
                parameters: [{ $ref: '#/components/parameters/requestId' }],
                summary: 'Update a draft request',
                responses: {
                    200: { description: 'Updated request' },
                    409: { description: 'Request is no longer a draft' },
                },
            },
        },
        '/api/requests/{id}/submit': {
            post: {
                parameters: [{ $ref: '#/components/parameters/requestId' }],
                summary: 'Submit a draft for review',
                responses: {
                    200: { description: 'Submitted request' },
                    409: { description: 'Invalid request state' },
                },
            },
        },
        '/api/requests/{id}/approve': {
            post: {
                parameters: [{ $ref: '#/components/parameters/requestId' }],
                summary: 'Approve an assigned request',
                responses: {
                    200: { description: 'Approved request' },
                    403: { description: 'Reviewer access denied' },
                    409: { description: 'Invalid request state' },
                },
            },
        },
        '/api/requests/{id}/reject': {
            post: {
                parameters: [{ $ref: '#/components/parameters/requestId' }],
                summary: 'Reject an assigned request',
                responses: {
                    200: { description: 'Rejected request' },
                    400: { description: 'Rejection reason is invalid' },
                    403: { description: 'Reviewer access denied' },
                },
            },
        },
        '/api/requests/{id}/cancel': {
            post: {
                parameters: [{ $ref: '#/components/parameters/requestId' }],
                summary: 'Cancel a request',
                responses: {
                    200: { description: 'Cancelled request' },
                    403: { description: 'Cancellation access denied' },
                    409: { description: 'Invalid request state' },
                },
            },
        },
        '/api/requests/{id}/audit': {
            get: {
                parameters: [{ $ref: '#/components/parameters/requestId' }],
                summary: 'Read the request audit timeline',
                responses: { 200: { description: 'Audit events' } },
            },
        },
        '/api/requests/{id}/comments': {
            get: {
                parameters: [{ $ref: '#/components/parameters/requestId' }],
                summary: 'List request comments',
                responses: { 200: { description: 'Comments' } },
            },
            post: {
                parameters: [{ $ref: '#/components/parameters/requestId' }],
                summary: 'Add a comment',
                responses: {
                    201: { description: 'Comment created' },
                    400: { description: 'Comment validation failed' },
                },
            },
        },
        '/api/approvals': {
            get: {
                summary: 'Get the approval queue and summary',
                responses: {
                    200: { description: 'Approval queue' },
                    403: { description: 'Manager or admin role required' },
                },
            },
        },
        '/api/dashboard': {
            get: {
                summary: 'Get role-specific dashboard totals',
                responses: { 200: { description: 'Dashboard summary' } },
            },
        },
        '/api/employee/dashboard': {
            get: {
                summary: 'Employee dashboard endpoint',
                responses: { 200: { description: 'Employee dashboard' } },
            },
        },
        '/api/manager/approvals': {
            get: {
                summary: 'Manager approvals endpoint',
                responses: { 200: { description: 'Pending approvals' } },
            },
        },
        '/api/admin/dashboard': {
            get: {
                summary: 'Admin dashboard endpoint',
                responses: { 200: { description: 'Welcome admin' } },
            },
        },
    },
};

export function createApp({ pool, config = {}, logger = console }) {
    const jwtConfig = {
        key: config.jwtKey ?? process.env.JWT_SIGNING_KEY ?? process.env.JWT_KEY ?? '',
        issuer: config.jwtIssuer ?? process.env.JWT_ISSUER ?? 'OpsFlow',
        audience: config.jwtAudience ?? process.env.JWT_AUDIENCE ?? 'OpsFlow',
        expiresInMinutes: Number(config.jwtExpiresInMinutes ?? process.env.JWT_EXPIRES_IN_MINUTES ?? 60),
    };
    if (
        Buffer.byteLength(jwtConfig.key) < 32 ||
        !Number.isFinite(jwtConfig.expiresInMinutes) ||
        jwtConfig.expiresInMinutes <= 0
    )
        throw new Error('Configure JWT_SIGNING_KEY with at least 32 bytes and a positive JWT_EXPIRES_IN_MINUTES.');

    const app = express();
    app.disable('x-powered-by');
    const trustedProxies =
        config.trustedProxies ??
        (process.env.TRUSTED_PROXIES ?? '')
            .split(',')
            .map((proxy) => proxy.trim())
            .filter(Boolean);
    app.set('trust proxy', trustedProxies.length ? trustedProxies : false);
    app.use(helmet({ crossOriginResourcePolicy: false, contentSecurityPolicy: false }));
    const origins =
        config.allowedOrigins ??
        (process.env.CORS_ALLOWED_ORIGINS ?? 'http://localhost:5173')
            .split(',')
            .map((origin) => origin.trim())
            .filter(Boolean);
    app.use(
        cors({
            origin(origin, callback) {
                if (!origin || origins.includes(origin)) callback(null, true);
                else callback(new Error('Origin is not allowed by CORS.'));
            },
            methods: ['GET', 'POST', 'PUT', 'OPTIONS'],
            allowedHeaders: ['Authorization', 'Content-Type'],
        }),
    );
    app.use(express.json({ limit: '64kb' }));
    app.use((req, res, next) => {
        req.traceId = crypto.randomUUID();
        res.setHeader('X-Request-Id', req.traceId);
        next();
    });
    app.param('id', (req, _res, next, id) =>
        /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
            ? next()
            : next(new HttpError(404, 'Request not found.', 'Resource not found.')),
    );

    const auth = createAuthMiddleware(jwtConfig);
    app.get('/health/live', (_req, res) => res.json({ status: 'Healthy', service: 'OpsFlow API' }));
    app.get(['/health/ready', '/health'], async (_req, res) => {
        try {
            await pool.query('SELECT 1');
            res.json({ status: 'Healthy', service: 'OpsFlow API', timestamp: new Date().toISOString() });
        } catch {
            res.status(503).json({ status: 'Unhealthy', service: 'OpsFlow API' });
        }
    });
    app.get('/swagger/v1/swagger.json', (_req, res) => res.json(apiSpec));
    app.use('/swagger', swaggerUi.serve, swaggerUi.setup(apiSpec));

    registerAuthRoutes(app, { pool, authRateLimit: auth.authRateLimit, requireAuth: auth.requireAuth, jwtConfig });
    registerRequestRoutes(app, { pool, requireAuth: auth.requireAuth, requireRoles: auth.requireRoles });
    registerDashboardRoutes(app, { pool, requireAuth: auth.requireAuth, requireRoles: auth.requireRoles });

    app.use((req, res) =>
        res.status(404).type('application/problem+json').json({
            status: 404,
            title: 'Not found.',
            detail: 'The requested endpoint was not found.',
            instance: req.path,
            traceId: req.traceId,
        }),
    );
    app.use((error, req, res, _next) => {
        const status =
            error instanceof HttpError
                ? error.status
                : error.type === 'entity.too.large'
                  ? 413
                  : error instanceof SyntaxError && error.status === 400
                    ? 400
                    : 500;
        if (status >= 500)
            logger.error?.('Unhandled OpsFlow API error', {
                method: req.method,
                path: req.path,
                traceId: req.traceId,
                error,
            });
        if (res.headersSent) return;
        res.status(status)
            .type('application/problem+json')
            .json({
                status,
                title:
                    error.title ??
                    (status === 413 ? 'Request too large.' : status === 500 ? 'Unexpected error.' : 'Invalid request.'),
                detail: status >= 500 ? 'An unexpected error occurred.' : error.message,
                instance: req.path,
                traceId: req.traceId,
            });
    });
    return app;
}
