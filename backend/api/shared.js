import crypto from 'node:crypto';

export const roles = { 1: 'Employee', 2: 'Manager', 3: 'Admin' };
export const categories = {
    1: 'Equipment',
    2: 'Training',
    3: 'SoftwareAccess',
    4: 'Expense',
    5: 'Leave',
    6: 'Other',
};
export const statuses = {
    1: 'Draft',
    2: 'Submitted',
    3: 'UnderReview',
    4: 'Approved',
    5: 'Rejected',
    6: 'Cancelled',
};
export const activeStatuses = [2, 3];
export const now = () => new Date().toISOString();
export const uuid = () => crypto.randomUUID();

export class HttpError extends Error {
    constructor(status, message, title = 'Request failed.') {
        super(message);
        this.status = status;
        this.title = title;
    }
}

export const bad = (message) => {
    throw new HttpError(400, message, 'Validation failed.');
};
export const notFound = (message = 'Request not found.') => {
    throw new HttpError(404, message, 'Resource not found.');
};
export const forbidden = (message) => {
    throw new HttpError(403, message, 'Forbidden.');
};
export const conflict = (message) => {
    throw new HttpError(409, message, 'Conflict.');
};

function encode(value) {
    return Buffer.from(JSON.stringify(value)).toString('base64url');
}

export function signToken(user, config) {
    const iat = Math.floor(Date.now() / 1000);
    const header = encode({ alg: 'HS256', typ: 'JWT' });
    const payload = encode({
        sub: user.id,
        nameid: user.id,
        email: user.email,
        name: user.name,
        role: typeof user.role === 'number' ? roles[user.role] : user.role,
        iss: config.issuer,
        aud: config.audience,
        iat,
        exp: iat + config.expiresInMinutes * 60,
    });
    const content = `${header}.${payload}`;
    const signature = crypto.createHmac('sha256', config.key).update(content).digest('base64url');
    return `${content}.${signature}`;
}

export function verifyToken(token, config) {
    const [header, payload, signature, extra] = token.split('.');
    if (!header || !payload || !signature || extra) throw new Error('Malformed token');
    const content = `${header}.${payload}`;
    const expected = crypto.createHmac('sha256', config.key).update(content).digest();
    const supplied = Buffer.from(signature, 'base64url');
    if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied))
        throw new Error('Invalid signature');
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const seconds = Math.floor(Date.now() / 1000);
    if (
        data.iss !== config.issuer ||
        data.aud !== config.audience ||
        typeof data.exp !== 'number' ||
        data.exp <= seconds ||
        !data.sub ||
        !roles[Object.keys(roles).find((key) => roles[key] === data.role)]
    )
        throw new Error('Invalid claims');
    return { id: data.sub, email: data.email, name: data.name, role: data.role };
}

export async function inTransaction(pool, callback) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        try {
            await client.query('ROLLBACK');
        } catch {
            // Preserve the original failure.
        }
        throw error;
    } finally {
        client.release();
    }
}

export function mapRequest(row) {
    return {
        id: row.Id,
        title: row.Title,
        description: row.Description,
        category: categories[row.Category],
        status: statuses[row.Status],
        createdByName: row.CreatedByName ?? '',
        assignedReviewerName: row.ReviewerName ?? null,
        createdByUserId: row.CreatedByUserId,
        createdAt: row.CreatedAt,
        updatedAt: row.UpdatedAt,
        submittedAt: row.SubmittedAt,
        reviewedAt: row.ReviewedAt,
        assignedReviewerId: row.AssignedReviewerId,
    };
}

export const requestSelect = `SELECT r.*, creator."Name" AS "CreatedByName", reviewer."Name" AS "ReviewerName" FROM "Requests" r JOIN "Users" creator ON creator."Id"=r."CreatedByUserId" LEFT JOIN "Users" reviewer ON reviewer."Id"=r."AssignedReviewerId"`;
const requestSelectWithEmails = `SELECT r.*, creator."Name" AS "CreatedByName", creator."Email" AS "CreatorEmail", reviewer."Name" AS "ReviewerName", reviewer."Email" AS "ReviewerEmail" FROM "Requests" r JOIN "Users" creator ON creator."Id"=r."CreatedByUserId" LEFT JOIN "Users" reviewer ON reviewer."Id"=r."AssignedReviewerId"`;

export async function getDetail(db, id) {
    const { rows } = await db.query(`${requestSelectWithEmails} WHERE r."Id"=$1`, [id]);
    const row = rows[0];
    if (!row) return null;
    const [comments, audit] = await Promise.all([
        db.query(
            `SELECT c."Id",c."Body",c."CreatedAt",u."Id" AS "AuthorId",u."Name" AS "AuthorName",u."Email" AS "AuthorEmail" FROM "RequestComments" c JOIN "Users" u ON u."Id"=c."UserId" WHERE c."RequestId"=$1 ORDER BY c."CreatedAt",c."Id"`,
            [id],
        ),
        db.query(
            `SELECT a."Id",a."Action",a."Description",a."CreatedAt",u."Id" AS "PerformerId",u."Name" AS "PerformerName",u."Email" AS "PerformerEmail" FROM "AuditLogs" a JOIN "Users" u ON u."Id"=a."UserId" WHERE a."RequestId"=$1 ORDER BY a."CreatedAt",a."Id"`,
            [id],
        ),
    ]);
    return {
        id: row.Id,
        title: row.Title,
        description: row.Description,
        category: categories[row.Category],
        status: statuses[row.Status],
        createdBy: { id: row.CreatedByUserId, name: row.CreatedByName, email: row.CreatorEmail },
        assignedReviewer: row.AssignedReviewerId
            ? { id: row.AssignedReviewerId, name: row.ReviewerName, email: row.ReviewerEmail }
            : null,
        createdAt: row.CreatedAt,
        updatedAt: row.UpdatedAt,
        submittedAt: row.SubmittedAt,
        reviewedAt: row.ReviewedAt,
        cancelledAt: row.CancelledAt,
        rejectionReason: row.RejectionReason,
        comments: comments.rows.map((comment) => ({
            id: comment.Id,
            content: comment.Body,
            createdAt: comment.CreatedAt,
            author: { id: comment.AuthorId, name: comment.AuthorName, email: comment.AuthorEmail },
        })),
        auditLogs: audit.rows.map((entry) => ({
            id: entry.Id,
            action: entry.Action,
            description: entry.Description || null,
            createdAt: entry.CreatedAt,
            performedBy: { id: entry.PerformerId, name: entry.PerformerName, email: entry.PerformerEmail },
        })),
    };
}

export async function logAudit(db, requestId, userId, action, description) {
    const timestamp = now();
    await db.query(
        `INSERT INTO "AuditLogs" ("Id","RequestId","UserId","Action","Description","Metadata","CreatedAt","UpdatedAt") VALUES ($1,$2,$3,$4,$5,NULL,$6,$6)`,
        [uuid(), requestId, userId, action, description, timestamp],
    );
}

export async function assignReviewer(db, preferredId) {
    if (preferredId) {
        const { rows } = await db.query('SELECT "Id" FROM "Users" WHERE "Id"=$1 AND "Role"=2', [preferredId]);
        if (rows[0]) return rows[0].Id;
    }
    const { rows } = await db.query(
        `SELECT u."Id" FROM "Users" u LEFT JOIN "Requests" r ON r."AssignedReviewerId"=u."Id" AND r."Status"=ANY($1::int[]) WHERE u."Role"=2 GROUP BY u."Id",u."CreatedAt" ORDER BY COUNT(r."Id"),u."CreatedAt",u."Id" LIMIT 1`,
        [activeStatuses],
    );
    if (!rows[0]) throw new HttpError(400, 'No managers are available to review requests.', 'Invalid operation.');
    return rows[0].Id;
}

export function validateRequest(body, { submit = false, update = false } = {}) {
    const request = body ?? {};
    if (typeof request.title !== 'string' || request.title.length > 200)
        bad('The Title field must be a string with a maximum length of 200.');
    if (typeof request.description !== 'string' || request.description.length > 5000)
        bad('The Description field must be a string with a maximum length of 5000.');
    const category =
        typeof request.category === 'string'
            ? Object.entries(categories).find(
                  ([, value]) => value.toLowerCase() === request.category.toLowerCase(),
              )?.[0]
            : Number(request.category);
    if (!categories[category]) bad('Category is invalid.');
    if (
        update &&
        request.assignedReviewerId != null &&
        !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(request.assignedReviewerId)
    )
        bad('AssignedReviewerId must be a valid UUID.');
    if (submit && (!request.title.trim() || !request.description.trim()))
        bad('Request must have title, description, and category before submitting.');
    return {
        title: request.title,
        description: request.description,
        category: Number(category),
        assignedReviewerId: request.assignedReviewerId ?? null,
        submit: Boolean(request.submit),
    };
}

export function parseQuery(query) {
    const page = Math.max(1, Number.parseInt(query.page ?? '1', 10) || 1);
    const requestedPageSize = Number.parseInt(query.pageSize ?? '10', 10);
    const pageSize =
        requestedPageSize <= 0 || !Number.isFinite(requestedPageSize) ? 10 : Math.min(100, requestedPageSize);
    let sortBy = query.sortBy || 'updatedAt';
    let sortDirection = query.sortDirection || 'desc';
    if (query.sort) {
        const split = query.sort.trim().split('_');
        if (split.length === 2) [sortBy, sortDirection] = split;
    }
    const sorts = { updatedAt: 'UpdatedAt', createdAt: 'CreatedAt', title: 'Title', status: 'Status' };
    const sortCol = Object.entries(sorts).find(([key]) => key.toLowerCase() === String(sortBy).toLowerCase())?.[1];
    if (!sortCol || !['asc', 'desc'].includes(String(sortDirection).toLowerCase()))
        bad('Unsupported sort. Use sortBy of updatedAt, createdAt, title, or status and sortDirection of asc or desc.');
    return {
        page,
        pageSize,
        search: String(query.search ?? '').trim(),
        sortCol,
        direction: String(sortDirection).toUpperCase(),
        status: enumNumber(query.status, statuses, 'Status'),
        category: enumNumber(query.category, categories, 'Category'),
    };
}

function enumNumber(value, values, label) {
    if (value == null || value === '') return null;
    const number = Number(value);
    if (Number.isInteger(number) && values[number]) return number;
    const entry = Object.entries(values).find(([, item]) => item.toLowerCase() === String(value).toLowerCase());
    if (!entry) bad(`${label} is invalid.`);
    return Number(entry[0]);
}

export function visibleWhere(user, alias = 'r') {
    if (user.role === 'Admin') return { sql: 'TRUE', values: [] };
    if (user.role === 'Manager')
        return { sql: `(${alias}."AssignedReviewerId"=$1 OR ${alias}."CreatedByUserId"=$1)`, values: [user.id] };
    return { sql: `${alias}."CreatedByUserId"=$1`, values: [user.id] };
}

export function canView(user, row) {
    return (
        user.role === 'Admin' ||
        row.CreatedByUserId === user.id ||
        (user.role === 'Manager' && row.AssignedReviewerId === user.id)
    );
}

export function appendRequestFilters(query, clauses, values) {
    if (query.search) {
        values.push(`%${query.search}%`);
        clauses.push(`(r."Title" ILIKE $${values.length} OR r."Description" ILIKE $${values.length})`);
    }
    if (query.status) {
        values.push(query.status);
        clauses.push(`r."Status"=$${values.length}`);
    }
    if (query.category) {
        values.push(query.category);
        clauses.push(`r."Category"=$${values.length}`);
    }
    return clauses.join(' AND ');
}

export function addPagination(values, query) {
    values.push(query.pageSize, (query.page - 1) * query.pageSize);
    return { limit: values.length - 1, offset: values.length };
}

export function mapRequestFromDetail(detail) {
    return {
        id: detail.id,
        title: detail.title,
        description: detail.description,
        category: detail.category,
        status: detail.status,
        createdByName: detail.createdBy.name,
        assignedReviewerName: detail.assignedReviewer?.name ?? null,
        createdByUserId: detail.createdBy.id,
        createdAt: detail.createdAt,
        updatedAt: detail.updatedAt,
        submittedAt: detail.submittedAt,
        reviewedAt: detail.reviewedAt,
        assignedReviewerId: detail.assignedReviewer?.id ?? null,
    };
}

export async function lockRequest(db, id) {
    const { rows } = await db.query('SELECT * FROM "Requests" WHERE "Id"=$1 FOR UPDATE', [id]);
    return rows[0] ?? null;
}

export async function updateRequest(db, row, fields) {
    const mapping = {
        Title: 'Title',
        Description: 'Description',
        Category: 'Category',
        Status: 'Status',
        AssignedReviewerId: 'AssignedReviewerId',
        SubmittedAt: 'SubmittedAt',
        ReviewedAt: 'ReviewedAt',
        CancelledAt: 'CancelledAt',
        RejectionReason: 'RejectionReason',
        UpdatedAt: 'UpdatedAt',
    };
    const keys = Object.keys(fields);
    const values = keys.map((key) => fields[key]);
    const assignments = keys.map((key, index) => `"${mapping[key]}"=$${index + 1}`);
    values.push(row.Id, row.Version);
    const result = await db.query(
        `UPDATE "Requests" SET ${assignments.join(',')},"Version"="Version"+1 WHERE "Id"=$${values.length - 1} AND "Version"=$${values.length}`,
        values,
    );
    if (result.rowCount !== 1) conflict('The request was changed by another operation. Reload and try again.');
}

export async function requestForComment(db, id, lock = false) {
    const { rows } = await db.query(
        `SELECT "Id","CreatedByUserId","AssignedReviewerId" FROM "Requests" WHERE "Id"=$1${lock ? ' FOR UPDATE' : ''}`,
        [id],
    );
    return rows[0] ?? notFound();
}

export function canComment(user, request) {
    return (
        user.role === 'Admin' ||
        (user.role === 'Manager' && request.AssignedReviewerId === user.id) ||
        (user.role === 'Employee' && request.CreatedByUserId === user.id)
    );
}
