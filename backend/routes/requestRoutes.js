import {
    activeStatuses,
    addPagination,
    appendRequestFilters,
    assignReviewer,
    bad,
    canComment,
    canView,
    categories,
    conflict,
    forbidden,
    getDetail,
    HttpError,
    inTransaction,
    lockRequest,
    logAudit,
    mapRequest,
    mapRequestFromDetail,
    notFound,
    now,
    parseQuery,
    requestForComment,
    requestSelect,
    statuses,
    updateRequest,
    uuid,
    validateRequest,
    visibleWhere,
} from '../api/shared.js';

export function registerRequestRoutes(app, { pool, requireAuth, requireRoles }) {
    app.post('/api/requests', requireAuth, requireRoles('Employee'), async (req, res) => {
        const data = validateRequest(req.body, { submit: Boolean(req.body?.submit) });
        const id = await inTransaction(pool, async (db) => {
            const { rows: users } = await db.query('SELECT "Role" FROM "Users" WHERE "Id"=$1', [req.user.id]);
            if (!users[0]) throw new HttpError(403, 'User not found.', 'Forbidden.');
            if (users[0].Role !== 1) forbidden('Only employees can create requests.');

            const requestId = uuid();
            const timestamp = now();
            const reviewer = data.submit ? await assignReviewer(db, null) : null;
            const status = data.submit ? 2 : 1;
            await db.query(
                `INSERT INTO "Requests" ("Id","Title","Description","Category","Status","Version","CreatedByUserId","AssignedReviewerId","SubmittedAt","ReviewedAt","CancelledAt","RejectionReason","CreatedAt","UpdatedAt") VALUES ($1,$2,$3,$4,$5,0,$6,$7,$8,NULL,NULL,NULL,$9,$9)`,
                [
                    requestId,
                    data.title,
                    data.description,
                    data.category,
                    status,
                    req.user.id,
                    reviewer,
                    data.submit ? timestamp : null,
                    timestamp,
                ],
            );
            await logAudit(
                db,
                requestId,
                req.user.id,
                'RequestCreated',
                data.submit ? 'Created and submitted request.' : 'Created draft request.',
            );
            if (data.submit)
                await logAudit(db, requestId, req.user.id, 'RequestSubmitted', 'Submitted request for review.');
            return requestId;
        });

        const detail = await getDetail(pool, id);
        res.status(201).location(`/api/requests/${id}`).json(mapRequestFromDetail(detail));
    });

    app.get('/api/requests', requireAuth, async (req, res) => {
        const query = parseQuery(req.query);
        const visibility = visibleWhere(req.user);
        const values = [...visibility.values];
        const where = appendRequestFilters(query, [visibility.sql], values);
        const count = await pool.query(`SELECT COUNT(*)::int AS total FROM "Requests" r WHERE ${where}`, values);
        const { limit, offset } = addPagination(values, query);
        const result = await pool.query(
            `${requestSelect} WHERE ${where} ORDER BY r."${query.sortCol}" ${query.direction},r."Id" LIMIT $${limit} OFFSET $${offset}`,
            values,
        );
        const totalCount = count.rows[0].total;
        res.json({
            items: result.rows.map(mapRequest),
            page: query.page,
            pageSize: query.pageSize,
            totalCount,
            totalPages: Math.ceil(totalCount / query.pageSize),
        });
    });

    app.get('/api/requests/pending', requireAuth, requireRoles('Manager', 'Admin'), async (req, res) => {
        const values = [[...activeStatuses]];
        let where = 'r."Status"=ANY($1::int[])';
        if (req.user.role === 'Manager') {
            values.push(req.user.id);
            where += ` AND r."AssignedReviewerId"=$${values.length}`;
        }
        const { rows } = await pool.query(`${requestSelect} WHERE ${where} ORDER BY r."UpdatedAt" DESC,r."Id"`, values);
        res.json(rows.map(mapRequest));
    });

    app.get('/api/approvals', requireAuth, requireRoles('Manager', 'Admin'), async (req, res) => {
        const query = parseQuery(req.query);
        const values = [activeStatuses];
        let base = 'r."Status"=ANY($1::int[])';
        if (req.user.role === 'Manager') {
            values.push(req.user.id);
            base += ` AND r."AssignedReviewerId"=$${values.length}`;
        }
        const stats = await pool.query(
            `SELECT COUNT(*)::int AS pending,COUNT(*) FILTER (WHERE COALESCE(r."SubmittedAt",r."UpdatedAt") <= NOW()-INTERVAL '2 days')::int AS overdue FROM "Requests" r WHERE ${base}`,
            values,
        );

        const filterValues = [...values];
        const where = appendRequestFilters(query, [base], filterValues);
        const count = await pool.query(`SELECT COUNT(*)::int AS total FROM "Requests" r WHERE ${where}`, filterValues);
        const { limit, offset } = addPagination(filterValues, query);
        const { rows } = await pool.query(
            `SELECT r."Id",r."Title",r."Category",r."Status",u."Name" AS "CreatedByName",COALESCE(r."SubmittedAt",r."CreatedAt") AS "EffectiveSubmittedAt",r."UpdatedAt" FROM "Requests" r JOIN "Users" u ON u."Id"=r."CreatedByUserId" WHERE ${where} ORDER BY r."${query.sortCol}" ${query.direction},r."Id" LIMIT $${limit} OFFSET $${offset}`,
            filterValues,
        );
        const totalCount = count.rows[0].total;
        res.json({
            items: rows.map((row) => ({
                id: row.Id,
                title: row.Title,
                category: categories[row.Category],
                status: statuses[row.Status],
                createdByName: row.CreatedByName,
                submittedAt: row.EffectiveSubmittedAt,
                updatedAt: row.UpdatedAt,
            })),
            summary: stats.rows[0],
            page: query.page,
            pageSize: query.pageSize,
            totalCount,
            totalPages: Math.ceil(totalCount / query.pageSize),
        });
    });

    app.get('/api/requests/:id/audit', requireAuth, async (req, res) => {
        const { rows: requestRows } = await pool.query(
            'SELECT "CreatedByUserId","AssignedReviewerId" FROM "Requests" WHERE "Id"=$1',
            [req.params.id],
        );
        const request = requestRows[0];
        if (!request) notFound();
        if (!canView(req.user, request)) forbidden('You are not authorized to view this request.');
        const { rows } = await pool.query(
            'SELECT "Id","RequestId","UserId","Action","Description","Metadata","CreatedAt" FROM "AuditLogs" WHERE "RequestId"=$1 ORDER BY "CreatedAt","Id"',
            [req.params.id],
        );
        res.json(
            rows.map((entry) => ({
                id: entry.Id,
                requestId: entry.RequestId,
                userId: entry.UserId,
                action: entry.Action,
                description: entry.Description,
                metadata: entry.Metadata,
                createdAt: entry.CreatedAt,
            })),
        );
    });

    app.get('/api/requests/:id/comments', requireAuth, async (req, res) => {
        const request = await requestForComment(pool, req.params.id);
        if (!canComment(req.user, request)) forbidden('You are not authorized to view comments for this request.');
        const { rows } = await pool.query(
            'SELECT c."Id",c."Body",c."CreatedAt",u."Id" AS "UserId",u."Name",u."Email" FROM "RequestComments" c JOIN "Users" u ON u."Id"=c."UserId" WHERE c."RequestId"=$1 ORDER BY c."CreatedAt","Id"',
            [req.params.id],
        );
        res.json(
            rows.map((comment) => ({
                id: comment.Id,
                content: comment.Body,
                createdAt: comment.CreatedAt,
                author: { id: comment.UserId, name: comment.Name, email: comment.Email },
            })),
        );
    });

    app.post('/api/requests/:id/comments', requireAuth, async (req, res) => {
        const content = req.body?.content;
        if (typeof content !== 'string' || content.trim().length < 2 || content.trim().length > 1000)
            bad('Comment must be between 2 and 1000 characters.');
        const result = await inTransaction(pool, async (db) => {
            const request = await requestForComment(db, req.params.id, true);
            if (!canComment(req.user, request)) forbidden('You are not authorized to comment on this request.');
            const { rows: users } = await db.query('SELECT "Name","Email" FROM "Users" WHERE "Id"=$1', [req.user.id]);
            const timestamp = now();
            const commentId = uuid();
            await db.query(
                'INSERT INTO "RequestComments" ("Id","RequestId","UserId","Body","CreatedAt","UpdatedAt") VALUES ($1,$2,$3,$4,$5,$5)',
                [commentId, req.params.id, req.user.id, content.trim(), timestamp],
            );
            await logAudit(db, req.params.id, req.user.id, 'CommentAdded', 'Added comment to request.');
            return {
                id: commentId,
                content: content.trim(),
                createdAt: timestamp,
                author: { id: req.user.id, name: users[0].Name, email: users[0].Email },
            };
        });
        res.status(201).json(result);
    });

    app.get('/api/requests/:id', requireAuth, async (req, res) => {
        const { rows } = await pool.query(
            'SELECT "CreatedByUserId","AssignedReviewerId" FROM "Requests" WHERE "Id"=$1',
            [req.params.id],
        );
        const request = rows[0];
        if (!request) notFound();
        if (!canView(req.user, request)) forbidden('You are not authorized to view this request.');
        res.json(await getDetail(pool, req.params.id));
    });

    app.put('/api/requests/:id', requireAuth, requireRoles('Employee'), async (req, res) => {
        const data = validateRequest(req.body, { update: true });
        const id = await inTransaction(pool, async (db) => {
            const row = await lockRequest(db, req.params.id);
            if (!row) notFound();
            if (row.Status !== 1) conflict('Cannot edit a submitted request.');
            if (row.CreatedByUserId !== req.user.id) forbidden('You are not authorized to edit this request.');
            let assignedReviewerId = data.assignedReviewerId;
            if (assignedReviewerId) {
                const { rows: managers } = await db.query('SELECT "Id" FROM "Users" WHERE "Id"=$1 AND "Role"=2', [
                    assignedReviewerId,
                ]);
                if (!managers[0]) assignedReviewerId = null;
            }
            const timestamp = now();
            await updateRequest(db, row, {
                Title: data.title,
                Description: data.description,
                Category: data.category,
                AssignedReviewerId: assignedReviewerId,
                UpdatedAt: timestamp,
            });
            await logAudit(db, row.Id, req.user.id, 'RequestUpdated', 'Updated request details.');
            return row.Id;
        });
        res.json(await getDetail(pool, id));
    });

    app.post('/api/requests/:id/submit', requireAuth, requireRoles('Employee'), async (req, res) => {
        const id = await inTransaction(pool, async (db) => {
            const row = await lockRequest(db, req.params.id);
            if (!row) notFound();
            if (row.Status !== 1) conflict('Request must be in Draft status to submit.');
            if (row.CreatedByUserId !== req.user.id) forbidden('You are not authorized to submit this request.');
            if (!row.Title.trim() || !row.Description.trim() || !categories[row.Category])
                bad('Request must have title, description, and category before submitting.');
            const timestamp = now();
            const reviewer = await assignReviewer(db, row.AssignedReviewerId);
            await updateRequest(db, row, {
                Status: 2,
                AssignedReviewerId: reviewer,
                SubmittedAt: timestamp,
                UpdatedAt: timestamp,
            });
            await logAudit(db, row.Id, req.user.id, 'RequestSubmitted', 'Submitted request for review.');
            return row.Id;
        });
        res.json(await getDetail(pool, id));
    });

    for (const action of ['approve', 'reject']) {
        app.post(`/api/requests/:id/${action}`, requireAuth, requireRoles('Manager', 'Admin'), async (req, res) => {
            const id = await inTransaction(pool, async (db) => {
                const row = await lockRequest(db, req.params.id);
                if (!row) notFound();
                if (!activeStatuses.includes(row.Status))
                    conflict(`Only submitted or under review requests can be ${action}d.`);
                if (req.user.role === 'Manager' && row.AssignedReviewerId !== req.user.id)
                    forbidden(`Only the assigned reviewer can ${action} this request.`);
                const timestamp = now();
                const fields = {
                    Status: action === 'approve' ? 4 : 5,
                    ReviewedAt: timestamp,
                    UpdatedAt: timestamp,
                };
                if (action === 'reject') {
                    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
                    if (reason.length < 5 || reason.length > 1000)
                        bad('Rejection reason must be between 5 and 1000 characters.');
                    fields.RejectionReason = reason;
                }
                await updateRequest(db, row, fields);
                await logAudit(
                    db,
                    row.Id,
                    req.user.id,
                    action === 'approve' ? 'RequestApproved' : 'RequestRejected',
                    action === 'approve' ? 'Approved by manager.' : 'Rejected by manager.',
                );
                return row.Id;
            });
            res.json(await getDetail(pool, id));
        });
    }

    app.post('/api/requests/:id/cancel', requireAuth, requireRoles('Employee', 'Admin'), async (req, res) => {
        const id = await inTransaction(pool, async (db) => {
            const row = await lockRequest(db, req.params.id);
            if (!row) notFound();
            if (row.CreatedByUserId !== req.user.id && req.user.role !== 'Admin')
                forbidden('You are not authorized to cancel this request.');
            if ([4, 5, 6].includes(row.Status))
                conflict('Approved, rejected, or already cancelled requests cannot be cancelled.');
            const timestamp = now();
            await updateRequest(db, row, { Status: 6, CancelledAt: timestamp, UpdatedAt: timestamp });
            await logAudit(
                db,
                row.Id,
                req.user.id,
                'RequestCancelled',
                `Cancelled by ${row.CreatedByUserId === req.user.id ? 'owner' : 'admin'}.`,
            );
            return row.Id;
        });
        res.json(await getDetail(pool, id));
    });
}
