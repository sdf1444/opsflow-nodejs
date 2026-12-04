import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../app.js';
import { initializeDatabase } from '../db.js';

let database;
let app;
let employee;
let manager;
let admin;
let createdId;
const config = {
    jwtKey: 'test-only-signing-key-that-has-more-than-32-bytes',
    jwtIssuer: 'OpsFlow.Tests',
    jwtAudience: 'OpsFlow.TestClient',
    jwtExpiresInMinutes: 15,
};

before(async () => {
    database = new PGlite();
    const query = async (sql, values) => {
        const result = await database.query(sql, values);
        return { ...result, rowCount: result.affectedRows };
    };
    const pool = { query, connect: async () => ({ query, release() {} }) };
    await initializeDatabase(pool, { seedDevelopmentData: true });
    await initializeDatabase(pool);
    app = createApp({ pool, config, logger: { error() {} } });
    employee = (
        await request(app)
            .post('/api/auth/login')
            .send({ email: 'employee@example.com', password: 'Password123!' })
            .expect(200)
    ).body;
    manager = (
        await request(app)
            .post('/api/auth/login')
            .send({ email: 'manager@example.com', password: 'Password123!' })
            .expect(200)
    ).body;
    admin = (
        await request(app)
            .post('/api/auth/login')
            .send({ email: 'admin@example.com', password: 'Password123!' })
            .expect(200)
    ).body;
});

after(async () => {
    await database?.close();
});

test('complete API workflow: auth, create, assignment, visibility, comments, audit, approval, dashboards and validation', async () => {
    await request(app)
        .get('/health/live')
        .expect(200)
        .expect(({ body }) => assert.equal(body.status, 'Healthy'));
    await request(app).get('/health/ready').expect(200);
    await request(app).get('/api/auth/me').expect(401);
    await request(app).get('/swagger').redirects(1).expect(200);
    await request(app)
        .get('/swagger/v1/swagger.json')
        .expect(200)
        .expect(({ body }) => assert.ok(body.paths['/api/requests/{id}/comments']));

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${employee.token}`).expect(200);
    assert.equal(me.body.role, 'Employee');
    await request(app).post('/api/approvals').set('Authorization', `Bearer ${employee.token}`).expect(404);
    await request(app).get('/api/approvals').set('Authorization', `Bearer ${employee.token}`).expect(403);
    await request(app).get('/api/requests').set('Authorization', `Bearer ${employee.token}`).expect(200);

    const duplicateRegistration = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Duplicate User', email: 'employee@example.com', password: 'Password123!' })
        .expect(409);
    assert.match(duplicateRegistration.body.detail, /already exists/i);
    const registered = await request(app)
        .post('/api/auth/register')
        .send({ name: 'New User', email: 'new.user@example.com', password: 'Password123!' })
        .expect(201);
    assert.equal(registered.body.role, 'Employee');
    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${registered.body.token}`).expect(200);
    await request(app)
        .post('/api/auth/login')
        .send({ email: 'employee@example.com', password: 'incorrect' })
        .expect(401);
    await request(app).post('/api/auth/register').send({ name: 'X', email: 'bad', password: 'x' }).expect(400);

    const draftResponse = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${employee.token}`)
        .send({
            title: 'Laptop request',
            description: 'Replacement laptop for development work.',
            category: 'Equipment',
            submit: false,
        })
        .expect(201);
    assert.equal(draftResponse.body.status, 'Draft');
    createdId = draftResponse.body.id;
    await request(app)
        .get(`/api/requests/${createdId}`)
        .set('Authorization', `Bearer ${registered.body.token}`)
        .expect(403);
    await request(app)
        .get('/api/requests')
        .set('Authorization', `Bearer ${registered.body.token}`)
        .expect(200)
        .expect(({ body }) => assert.equal(body.totalCount, 0));
    await request(app).get(`/api/requests/${createdId}`).set('Authorization', `Bearer ${employee.token}`).expect(200);
    const updated = await request(app)
        .put(`/api/requests/${createdId}`)
        .set('Authorization', `Bearer ${employee.token}`)
        .send({
            title: 'Updated laptop request',
            description: 'Replacement laptop for development work.',
            category: 'Equipment',
        })
        .expect(200);
    assert.equal(updated.body.title, 'Updated laptop request');
    const submitted = await request(app)
        .post(`/api/requests/${createdId}/submit`)
        .set('Authorization', `Bearer ${employee.token}`)
        .expect(200);
    assert.equal(submitted.body.status, 'Submitted');
    assert.equal(submitted.body.assignedReviewer.name, 'Manager User');
    await request(app)
        .put(`/api/requests/${createdId}`)
        .set('Authorization', `Bearer ${employee.token}`)
        .send({ title: 'Too late', description: 'No longer editable.', category: 'Equipment' })
        .expect(409);

    await request(app).get(`/api/requests/${createdId}`).set('Authorization', `Bearer ${admin.token}`).expect(200);
    await request(app).get(`/api/requests/${createdId}`).set('Authorization', `Bearer ${manager.token}`).expect(200);
    const comments = await request(app)
        .post(`/api/requests/${createdId}/comments`)
        .set('Authorization', `Bearer ${employee.token}`)
        .send({ content: 'Please review this.' })
        .expect(201);
    assert.equal(comments.body.content, 'Please review this.');
    await request(app)
        .get(`/api/requests/${createdId}/comments`)
        .set('Authorization', `Bearer ${manager.token}`)
        .expect(200)
        .expect(({ body }) => assert.equal(body.length, 1));
    await request(app)
        .post(`/api/requests/${createdId}/comments`)
        .set('Authorization', `Bearer ${employee.token}`)
        .send({ content: 'x' })
        .expect(400);

    const filteredRequests = await request(app)
        .get('/api/requests?search=laptop&category=Equipment')
        .set('Authorization', `Bearer ${employee.token}`)
        .expect(200);
    assert.equal(filteredRequests.body.totalCount, 1);
    const filteredQueue = await request(app)
        .get('/api/approvals?search=laptop&category=Equipment')
        .set('Authorization', `Bearer ${manager.token}`)
        .expect(200);
    assert.equal(filteredQueue.body.items[0].id, createdId);

    const queue = await request(app)
        .get('/api/approvals?page=1&pageSize=5')
        .set('Authorization', `Bearer ${manager.token}`)
        .expect(200);
    assert.equal(queue.body.summary.pending, 1);
    assert.equal(queue.body.items[0].id, createdId);
    await request(app)
        .get('/api/requests/pending')
        .set('Authorization', `Bearer ${manager.token}`)
        .expect(200)
        .expect(({ body }) => assert.equal(body.length, 1));
    const managerDashboard = await request(app)
        .get('/api/dashboard')
        .set('Authorization', `Bearer ${manager.token}`)
        .expect(200);
    assert.equal(managerDashboard.body.totalAssignedCount, 1);
    await request(app).get('/api/employee/dashboard').set('Authorization', `Bearer ${employee.token}`).expect(200);
    await request(app).get('/api/manager/approvals').set('Authorization', `Bearer ${manager.token}`).expect(200);
    await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${admin.token}`).expect(200);

    const audit = await request(app)
        .get(`/api/requests/${createdId}/audit`)
        .set('Authorization', `Bearer ${employee.token}`)
        .expect(200);
    assert.deepEqual(
        audit.body.map((entry) => entry.action),
        ['RequestCreated', 'RequestUpdated', 'RequestSubmitted', 'CommentAdded'],
    );
    const detail = await request(app)
        .get(`/api/requests/${createdId}`)
        .set('Authorization', `Bearer ${employee.token}`)
        .expect(200);
    assert.equal(detail.body.comments[0].author.email, 'employee@example.com');
    assert.ok(detail.body.auditLogs.length >= 3);

    const approved = await request(app)
        .post(`/api/requests/${createdId}/approve`)
        .set('Authorization', `Bearer ${manager.token}`)
        .expect(200);
    assert.equal(approved.body.status, 'Approved');
    assert.equal(approved.body.auditLogs.find((entry) => entry.action === 'RequestApproved').description, 'Approved by manager.');
    await request(app)
        .post(`/api/requests/${createdId}/approve`)
        .set('Authorization', `Bearer ${manager.token}`)
        .expect(409);
    const filtered = await request(app)
        .get('/api/requests?status=Approved&sort=updatedAt_desc')
        .set('Authorization', `Bearer ${employee.token}`)
        .expect(200);
    assert.equal(filtered.body.totalCount, 1);
    assert.equal(filtered.body.items[0].id, createdId);

    const second = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${employee.token}`)
        .send({
            title: 'Training request',
            description: 'Training for the new platform.',
            category: 'Training',
            submit: true,
        })
        .expect(201);
    await request(app)
        .post(`/api/requests/${second.body.id}/reject`)
        .set('Authorization', `Bearer ${manager.token}`)
        .send({ reason: 'Insufficient detail' })
        .expect(200)
        .expect(({ body }) => {
            assert.equal(body.status, 'Rejected');
            assert.equal(body.auditLogs.find((entry) => entry.action === 'RequestRejected').description, 'Rejected by manager.');
        });
    await request(app)
        .post(`/api/requests/${second.body.id}/reject`)
        .set('Authorization', `Bearer ${manager.token}`)
        .send({ reason: 'No' })
        .expect(409);

    const third = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${employee.token}`)
        .send({
            title: 'Software access',
            description: 'Need access to project software.',
            category: 'SoftwareAccess',
            submit: false,
        })
        .expect(201);
    await request(app)
        .post(`/api/requests/${third.body.id}/cancel`)
        .set('Authorization', `Bearer ${employee.token}`)
        .expect(200)
        .expect(({ body }) => assert.equal(body.status, 'Cancelled'));
    await request(app)
        .post(`/api/requests/${third.body.id}/cancel`)
        .set('Authorization', `Bearer ${employee.token}`)
        .expect(409);

    const adminDashboard = await request(app)
        .get('/api/dashboard')
        .set('Authorization', `Bearer ${admin.token}`)
        .expect(200);
    assert.equal(adminDashboard.body.totalUsers, 4);
    assert.equal(adminDashboard.body.totalRequests, 3);
    assert.ok(adminDashboard.body.totalAuditEntries >= 8);
    await request(app).get('/api/requests?sortBy=unsafe').set('Authorization', `Bearer ${employee.token}`).expect(400);
    await request(app).get('/api/requests/not-a-guid').set('Authorization', `Bearer ${admin.token}`).expect(404);
});

test('admin approval and rejection identify the admin in the audit trail', async () => {
    for (const [action, auditAction, description] of [
        ['approve', 'RequestApproved', 'Approved by admin.'],
        ['reject', 'RequestRejected', 'Rejected by admin.'],
    ]) {
        const created = await request(app)
            .post('/api/requests')
            .set('Authorization', `Bearer ${employee.token}`)
            .send({
                title: `Admin ${action} request`,
                description: 'Request for testing the admin audit trail.',
                category: 'Equipment',
                submit: true,
            })
            .expect(201);
        const decision = await request(app)
            .post(`/api/requests/${created.body.id}/${action}`)
            .set('Authorization', `Bearer ${admin.token}`)
            .send(action === 'reject' ? { reason: 'Additional details required' } : {})
            .expect(200);
        const entry = decision.body.auditLogs.find((log) => log.action === auditAction);
        assert.equal(entry.description, description);
        assert.equal(entry.performedBy.email, 'admin@example.com');
    }
});

test('pending endpoints show assigned requests to managers and all requests to admins', async () => {
    await request(app)
        .post('/api/auth/register')
        .send({ name: 'Other Manager', email: 'other.manager@example.com', password: 'Password123!' })
        .expect(201);
    await database.query('UPDATE "Users" SET "Role"=2 WHERE "Email"=$1', ['other.manager@example.com']);
    const otherManager = (
        await request(app)
            .post('/api/auth/login')
            .send({ email: 'other.manager@example.com', password: 'Password123!' })
            .expect(200)
    ).body;
    const created = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${employee.token}`)
        .send({
            title: 'Reviewer scope request',
            description: 'Test visibility of pending requests.',
            category: 'Equipment',
            submit: true,
        })
        .expect(201);
    const detail = await request(app)
        .get(`/api/requests/${created.body.id}`)
        .set('Authorization', `Bearer ${employee.token}`)
        .expect(200);
    const assigned = detail.body.assignedReviewer.email === 'manager@example.com' ? manager : otherManager;
    const unassigned = assigned === manager ? otherManager : manager;

    for (const endpoint of ['/api/requests/pending', '/api/approvals']) {
        for (const [user, visible] of [[assigned, true], [unassigned, false], [admin, true]]) {
            const response = await request(app).get(endpoint).set('Authorization', `Bearer ${user.token}`).expect(200);
            const items = Array.isArray(response.body) ? response.body : response.body.items;
            assert.equal(items.some((item) => item.id === created.body.id), visible);
        }
    }
});
