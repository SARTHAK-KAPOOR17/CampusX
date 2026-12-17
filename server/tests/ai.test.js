// server/tests/ai.test.js
// No network and no demo data: the ai-service call is a fetch spy, and price stats use a test-only category.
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
const config = require('../src/config');
const { prisma } = require('../src/config/db');
const { seedCategories } = require('../prisma/seed');

const TEST_DOMAIN = '@aitest.campusx.local';
const STRONG_PASSWORD = 'Password123!';

describe('AI Suite', () => {
  const createdEmails = [];
  let student;
  let unverified;
  let categoryId;

  const createUser = async (prefix, verified = true) => {
    const email = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${TEST_DOMAIN}`.toLowerCase();
    createdEmails.push(email);
    const user = await prisma.user.create({
      data: {
        name: `AI ${prefix}`,
        email,
        passwordHash: await bcrypt.hash(STRONG_PASSWORD, 12),
        isActive: true,
        isVerifiedStudent: verified,
        ...(verified
          ? { collegeEmail: `a_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@chitkara.edu.in`, verifiedAt: new Date() }
          : {}),
      },
    });
    const login = await request(app).post('/api/auth/login').send({ email, password: STRONG_PASSWORD });
    return { user, token: login.body.data.accessToken };
  };

  const auth = (u) => ({ Authorization: `Bearer ${u.token}` });
  const categorize = (u, body) => {
    const req = request(app).post('/api/ai/categorize');
    return (u ? req.set(auth(u)) : req).send(body);
  };

  const original = { ...config.ai };
  let fetchSpy;
  const aiServiceSays = (body, status = 200) =>
    fetchSpy.mockResolvedValue({ ok: status < 400, status, json: async () => body });

  beforeAll(async () => {
    await seedCategories(prisma);
    categoryId = (await prisma.category.findFirst({ orderBy: { name: 'asc' } })).id;
    student = await createUser('student');
    unverified = await createUser('unverified', false);
  });

  beforeEach(() => {
    Object.assign(config.ai, original, { enabled: true, token: 'test-token', serviceUrl: 'http://ai.test' });
    fetchSpy = jest.spyOn(global, 'fetch').mockRejectedValue(new Error('unexpected network call'));
  });

  afterEach(() => fetchSpy.mockRestore());

  afterAll(async () => {
    Object.assign(config.ai, original);
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    await prisma.$disconnect();
  });

  describe('POST /api/ai/categorize', () => {
    const body = { title: 'Casio fx-991 calculator', description: 'Barely used' };

    it('needs login and a verified student', async () => {
      expect((await categorize(null, body)).statusCode).toBe(401);
      expect((await categorize(unverified, body)).statusCode).toBe(403);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('rejects a missing, empty or oversized title or description', async () => {
      for (const bad of [{}, { title: '' }, { title: 'x'.repeat(121) }, { title: 'ok', description: 'x'.repeat(2001) }]) {
        expect((await categorize(student, bad)).statusCode).toBe(422);
      }
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('is null and calls nothing when AI is turned off', async () => {
      config.ai.enabled = false;
      const res = await categorize(student, body);
      expect(res.statusCode).toBe(200);
      expect(res.body.data.suggestion).toBeNull();
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('returns the category the ai-service chose, sending the token, text and category list only', async () => {
      aiServiceSays({ categoryId });
      const res = await categorize(student, { title: '<b>Casio</b> calculator', description: 'Barely used' });
      expect(res.statusCode).toBe(200);
      expect(res.body.data.suggestion.categoryId).toBe(categoryId);
      expect(typeof res.body.data.suggestion.name).toBe('string');

      const [url, init] = fetchSpy.mock.calls[0];
      expect(url).toBe('http://ai.test/categorize');
      expect(init.headers['X-Internal-Token']).toBe('test-token');
      const sent = JSON.parse(init.body);
      expect(Object.keys(sent).sort()).toEqual(['categories', 'description', 'title']);
      expect(sent.title).toBe('Casio calculator');
      expect(sent.categories.find((c) => c.id === categoryId)).toBeTruthy();
    });

    it('is null when the ai-service names a category that does not exist', async () => {
      aiServiceSays({ categoryId: '11111111-1111-4111-8111-111111111111' });
      expect((await categorize(student, body)).body.data.suggestion).toBeNull();
    });

    it('is null, not an error, when the ai-service is down, slow, or broken', async () => {
      fetchSpy.mockRejectedValue(new Error('connect ECONNREFUSED'));
      expect((await categorize(student, body)).body.data.suggestion).toBeNull();

      aiServiceSays({ detail: 'Unauthorized' }, 401);
      const unauthorized = await categorize(student, body);
      expect(unauthorized.statusCode).toBe(200);
      expect(unauthorized.body.data.suggestion).toBeNull();

      fetchSpy.mockResolvedValue({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad json'); } });
      expect((await categorize(student, body)).body.data.suggestion).toBeNull();
    });
  });

  describe('GET /api/products/price-stats', () => {
    let statsCategory;
    let seller;
    const stats = (id, extra = '') => request(app).get(`/api/products/price-stats?categoryId=${id}${extra}`);

    const addListing = (price, over = {}) =>
      prisma.product.create({
        data: {
          sellerId: seller.user.id,
          categoryId: statsCategory.id,
          title: `Stats item ${price}`,
          description: 'Stats test',
          price,
          condition: 'GOOD',
          status: 'ACTIVE',
          ...over,
        },
      });

    beforeAll(async () => {
      seller = await createUser('statsseller');
      statsCategory = await prisma.category.create({
        data: { name: `AI stats test ${Date.now()}`, slug: `ai-stats-test-${Date.now()}` },
      });
    });

    afterAll(async () => {
      await prisma.product.deleteMany({ where: { categoryId: statsCategory.id } });
      await prisma.category.delete({ where: { id: statsCategory.id } });
    });

    it('validates categoryId and excludeId', async () => {
      expect((await request(app).get('/api/products/price-stats')).statusCode).toBe(422);
      expect((await stats('not-a-uuid')).statusCode).toBe(422);
      expect((await stats(statsCategory.id, '&excludeId=nope')).statusCode).toBe(422);
    });

    it('shows nothing below five comparable listings', async () => {
      for (const price of [100, 200, 300, 400]) await addListing(price);
      const res = await stats(statsCategory.id);
      expect(res.statusCode).toBe(200);
      expect(res.body.data.stats).toBeNull();
    });

    it('returns count, p25, median and p75 once there are five', async () => {
      const fifth = await addListing(500);
      const res = await stats(statsCategory.id);
      expect(res.body.data.stats).toEqual({ count: 5, p25: 200, median: 300, p75: 400 });

      // The listing being viewed is left out of its own comparison, which can drop the sample below five.
      const without = await stats(statsCategory.id, `&excludeId=${fifth.id}`);
      expect(without.body.data.stats).toBeNull();
    });

    it('ignores drafts, deleted listings, sold listings and listings without a price', async () => {
      await addListing(9000, { status: 'DRAFT' });
      await addListing(9000, { status: 'SOLD' });
      await addListing(9000, { deletedAt: new Date() });
      await addListing(null);
      const res = await stats(statsCategory.id);
      expect(res.body.data.stats).toEqual({ count: 5, p25: 200, median: 300, p75: 400 });
    });
  });
});
