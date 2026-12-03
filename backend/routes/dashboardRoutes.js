import { roles, statuses } from '../api/shared.js';

export function registerDashboardRoutes(app, { pool, requireAuth, requireRoles }) {
    app.get('/api/employee/dashboard', requireAuth, requireRoles('Employee'), (_req, res) =>
        res.json({ message: 'Employee dashboard' }),
    );
    app.get('/api/manager/approvals', requireAuth, requireRoles('Manager'), (_req, res) =>
        res.json({ message: 'Pending approvals' }),
    );
    app.get('/api/admin/dashboard', requireAuth, requireRoles('Admin'), (_req, res) =>
        res.json({ message: 'Welcome Admin' }),
    );

    app.get('/api/dashboard', requireAuth, async (req, res) => {
        const roleId = Object.entries(roles).find(([, name]) => name === req.user.role)?.[0];
        const { rows: users } = await pool.query('SELECT "Role" FROM "Users" WHERE "Id"=$1', [req.user.id]);
        if (!users[0] || String(users[0].Role) !== roleId) return res.status(401).end();

        const isAdmin = req.user.role === 'Admin';
        const scope =
            req.user.role === 'Manager' ? 'r."AssignedReviewerId"=$1' : isAdmin ? 'TRUE' : 'r."CreatedByUserId"=$1';
        const values = isAdmin ? [] : [req.user.id];
        const countsSql = `SELECT COUNT(*) FILTER (WHERE "Status"=1)::int AS "draftCount",COUNT(*) FILTER (WHERE "Status"=2)::int AS "submittedCount",COUNT(*) FILTER (WHERE "Status" IN (2,3))::int AS "pendingApprovalCount",COUNT(*) FILTER (WHERE "Status"=4)::int AS "approvedCount",COUNT(*) FILTER (WHERE "Status"=5)::int AS "rejectedCount",COUNT(*)::int AS total FROM "Requests" r WHERE ${scope}`;
        const {
            rows: [counts],
        } = await pool.query(countsSql, values);
        const recentSql = `SELECT r."Id",r."Title",r."Status",r."UpdatedAt",u."Name" AS "CreatedBy" FROM "Requests" r JOIN "Users" u ON u."Id"=r."CreatedByUserId" WHERE ${scope} ORDER BY r."UpdatedAt" DESC LIMIT 10`;
        const { rows: recent } = await pool.query(recentSql, values);
        const result = {
            draftCount: req.user.role === 'Manager' ? 0 : counts.draftCount,
            submittedCount: counts.submittedCount,
            pendingApprovalCount: counts.pendingApprovalCount,
            approvedCount: counts.approvedCount,
            rejectedCount: counts.rejectedCount,
            recentRequests: recent.map((request) => ({
                id: request.Id,
                title: request.Title,
                status: statuses[request.Status],
                updatedAt: request.UpdatedAt,
                createdBy: request.CreatedBy,
            })),
        };
        if (req.user.role === 'Manager') result.totalAssignedCount = counts.total;
        if (isAdmin) {
            const [usersCount, commentsCount, auditsCount] = await Promise.all([
                pool.query('SELECT COUNT(*)::int AS count FROM "Users"'),
                pool.query('SELECT COUNT(*)::int AS count FROM "RequestComments"'),
                pool.query('SELECT COUNT(*)::int AS count FROM "AuditLogs"'),
            ]);
            result.totalUsers = usersCount.rows[0].count;
            result.totalRequests = counts.total;
            result.totalComments = commentsCount.rows[0].count;
            result.totalAuditEntries = auditsCount.rows[0].count;
        }
        res.json(result);
    });
}
