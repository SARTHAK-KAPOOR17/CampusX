// server/tests/reports.test.js
const crypto = require('crypto');
const request = require('supertest');
const bcrypt = require('bcryptjs');

jest.mock('../src/services/storage', () => ({
  putObject: jest.fn(async ({ key }) => ({ key })),
  deleteObject: jest.fn(async () => {}),
  deleteObjects: jest.fn(async () => {}),
  listObjects: jest.fn(async () => []),
  getSignedReadUrl: jest.fn(async (key) => (key ? `https://storage.campusx.test/${key}?sig=mock` : null)),
  getPublicUrl: jest.fn((key) => (key ? `https://cdn.campusx.test/${key}` : null)),
  ensureStorageReady: jest.fn(async () => true),
}));

jest.setTimeout(30000);

const app = require('../src/app');
const { prisma } = require('../src/config/db');
const { seedCategories } = require('../prisma/seed');

const TEST_DOMAIN = '@reporttest.campusx.local';
const STRONG_PASSWORD = 'Password123!';

describe('Reports Suite', () => {
  const createdEmails = [];
  let categoryId;
  let seller;
  let reporter;
  let moderator;
  let unverified;

  const createUser = async (prefix, verified = true, role = 'STUDENT') => {
    const email = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${TEST_DOMAIN}`.toLowerCase();
    createdEmails.push(email);
    const user = await prisma.user.create({
      data: {
        name: `Report ${prefix}`,
        email,
        passwordHash: await bcrypt.hash(STRONG_PASSWORD, 12),
        role,
        isActive: true,
        isVerifiedStudent: verified,
        ...(verified
          ? { collegeEmail: `p_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@chitkara.edu.in`, verifiedAt: new Date() }
          : {}),
      },
    });
    const login = await request(app).post('/api/auth/login').send({ email, password: STRONG_PASSWORD });
    return { user, token: login.body.data.accessToken };
  };

  const auth = (u) => ({ Authorization: `Bearer ${u.token}` });

  const publishProduct = async (owner, title) => {
    const draft = await request(app)
      .post('/api/products')
      .set(auth(owner))
      .send({ title, description: 'Report test item', price: 500, condition: 'GOOD', categoryId, saveAsDraft: true });
    const productId = draft.body.data.product.id;
    const imageId = crypto.randomUUID();
    await prisma.productImage.create({
      data: {
        id: imageId, productId, storageKey: `products/${productId}/${imageId}`, position: 0, isPrimary: true,
        width: 800, height: 600, sizeBytes: 1000, blurDataUrl: 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=',
      },
    });
    await request(app).post(`/api/products/${productId}/publish`).set(auth(owner));
    return productId;
  };

  const report = (user, body) => request(app).post('/api/reports').set(auth(user)).send(body);

  beforeAll(async () => {
    await seedCategories(prisma);
    categoryId = (await prisma.category.findFirst({ orderBy: { name: 'asc' } })).id;
    seller = await createUser('seller');
    reporter = await createUser('reporter');
    moderator = await createUser('moderator', true, 'MODERATOR');
    unverified = await createUser('unverified', false);
  });

  afterAll(async () => {
    await prisma.report.deleteMany({ where: { reporterId: { in: [reporter.user.id, seller.user.id] } } });
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    await prisma.$disconnect();
  });

  it('needs login and a verified student', async () => {
    const body = { targetType: 'USER', targetId: seller.user.id, reason: 'SPAM' };
    expect((await request(app).post('/api/reports').send(body)).statusCode).toBe(401);
    expect((await report(unverified, body)).statusCode).toBe(403);
  });

  it('files a report on a listing and on a user, each once', async () => {
    const productId = await publishProduct(seller, 'Report listing item');
    const listing = await report(reporter, { targetType: 'LISTING', targetId: productId, reason: 'SCAM', details: '<i>Asks</i> for money first' });
    expect(listing.statusCode).toBe(201);
    expect(listing.body.data.report.status).toBe('OPEN');
    expect((await prisma.report.findUnique({ where: { id: listing.body.data.report.id } })).details).toBe('Asks for money first');
    expect((await report(reporter, { targetType: 'LISTING', targetId: productId, reason: 'SPAM' })).statusCode).toBe(409);

    const user = await report(reporter, { targetType: 'USER', targetId: seller.user.id, reason: 'HARASSMENT' });
    expect(user.statusCode).toBe(201);
    const [a, b] = await Promise.all([
      report(moderator, { targetType: 'USER', targetId: seller.user.id, reason: 'SPAM' }),
      report(moderator, { targetType: 'USER', targetId: seller.user.id, reason: 'SPAM' }),
    ]);
    expect([a.statusCode, b.statusCode].sort()).toEqual([201, 409]);
  });

  it('rejects own listing, self, unknown or deleted targets and bad input', async () => {
    const productId = await publishProduct(seller, 'Report rules item');
    expect((await report(seller, { targetType: 'LISTING', targetId: productId, reason: 'SPAM' })).statusCode).toBe(400);
    expect((await report(seller, { targetType: 'USER', targetId: seller.user.id, reason: 'SPAM' })).statusCode).toBe(400);
    expect((await report(reporter, { targetType: 'LISTING', targetId: crypto.randomUUID(), reason: 'SPAM' })).statusCode).toBe(404);
    expect((await report(reporter, { targetType: 'USER', targetId: crypto.randomUUID(), reason: 'SPAM' })).statusCode).toBe(404);

    await request(app).delete(`/api/products/${productId}`).set(auth(seller));
    expect((await report(reporter, { targetType: 'LISTING', targetId: productId, reason: 'SPAM' })).statusCode).toBe(404);

    const target = { targetType: 'USER', targetId: seller.user.id };
    expect((await report(reporter, { ...target, reason: 'RUDE' })).statusCode).toBe(422);
    expect((await report(reporter, { targetType: 'ORDER', targetId: seller.user.id, reason: 'SPAM' })).statusCode).toBe(422);
    expect((await report(reporter, { ...target, reason: 'OTHER', details: 'x'.repeat(501) })).statusCode).toBe(422);
  });

  it('lets only moderators and admins read the reports', async () => {
    const asStudent = await request(app).get('/api/admin/reports').set(auth(reporter));
    expect(asStudent.statusCode).toBe(403);
    const res = await request(app).get('/api/admin/reports').set(auth(moderator));
    expect(res.statusCode).toBe(200);
    expect(res.body.data.reports.length).toBeGreaterThan(0);
    expect(res.body.data.reports[0].reporter).toEqual(expect.objectContaining({ id: expect.any(String), name: expect.any(String) }));
    expect(JSON.stringify(res.body)).not.toContain(TEST_DOMAIN); // no reporter emails
    const resolved = await request(app).get('/api/admin/reports').query({ status: 'RESOLVED' }).set(auth(moderator));
    expect(resolved.body.data.reports.filter((r) => r.reporterId === reporter.user.id)).toHaveLength(0);
  });
});
