// server/tests/reviews.test.js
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

const TEST_DOMAIN = '@reviewtest.campusx.local';
const STRONG_PASSWORD = 'Password123!';

describe('Reviews Suite', () => {
  const createdEmails = [];
  let categoryId;
  let seller;
  let buyer;
  let buyer2;
  let outsider;
  let unverified;

  const createUser = async (prefix, verified = true) => {
    const email = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${TEST_DOMAIN}`.toLowerCase();
    createdEmails.push(email);
    const user = await prisma.user.create({
      data: {
        name: `Review ${prefix}`,
        email,
        passwordHash: await bcrypt.hash(STRONG_PASSWORD, 12),
        role: 'STUDENT',
        isActive: true,
        isVerifiedStudent: verified,
        ...(verified
          ? { collegeEmail: `r_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@chitkara.edu.in`, verifiedAt: new Date() }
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
      .send({ title, description: 'Review test item', price: 1000, condition: 'GOOD', categoryId, saveAsDraft: true });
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

  // A finished sale: offer accepted, then marked SOLD.
  const soldSale = async (buyerUser, title, sellerUser = seller) => {
    const productId = await publishProduct(sellerUser, title);
    const made = await request(app).post('/api/offers').set(auth(buyerUser)).send({ productId, amount: 800 });
    await request(app).patch(`/api/offers/${made.body.data.offer.id}/accept`).set(auth(sellerUser));
    const sold = await request(app).post(`/api/products/${productId}/status`).set(auth(sellerUser)).send({ status: 'SOLD' });
    expect(sold.statusCode).toBe(200);
    return productId;
  };

  const review = (user, productId, rating, extra = {}) =>
    request(app).post('/api/reviews').set(auth(user)).send({ productId, rating, ...extra });
  const rating = async (u) => {
    const row = await prisma.user.findUnique({ where: { id: u.user.id }, select: { ratingAverage: true, ratingCount: true } });
    return { avg: row.ratingAverage, count: row.ratingCount };
  };

  beforeAll(async () => {
    await seedCategories(prisma);
    categoryId = (await prisma.category.findFirst({ orderBy: { name: 'asc' } })).id;
    seller = await createUser('seller');
    buyer = await createUser('buyer');
    buyer2 = await createUser('buyer2');
    outsider = await createUser('outsider');
    unverified = await createUser('unverified', false);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    await prisma.$disconnect();
  });

  describe('who may review', () => {
    it('needs login and a verified student', async () => {
      const productId = await soldSale(buyer, 'Review access item');
      expect((await request(app).post('/api/reviews').send({ productId, rating: 5 })).statusCode).toBe(401);
      expect((await review(unverified, productId, 5)).statusCode).toBe(403);
    });

    it('rejects listings that are not sold, were not sold through an offer, or are unknown', async () => {
      const active = await publishProduct(seller, 'Review active item');
      expect((await review(buyer, active, 5)).statusCode).toBe(409);

      const noOffer = await publishProduct(seller, 'Review no offer item');
      await request(app).post(`/api/products/${noOffer}/status`).set(auth(seller)).send({ status: 'SOLD' });
      const res = await review(buyer, noOffer, 5);
      expect(res.statusCode).toBe(409);
      expect(res.body.message).toMatch(/not agreed through an offer/i);

      expect((await review(buyer, crypto.randomUUID(), 5)).statusCode).toBe(404);
    });

    it('lets only the buyer and the seller of the sale review it', async () => {
      const productId = await soldSale(buyer, 'Review parties item');
      expect((await review(outsider, productId, 5)).statusCode).toBe(403);
      expect((await review(buyer2, productId, 5)).statusCode).toBe(403);
    });
  });

  describe('writing a review', () => {
    it('rates the other side, updates their rating, and takes the reviewee from the sale not the client', async () => {
      const productId = await soldSale(buyer, 'Review write item');
      const before = await rating(seller);
      const outsiderBefore = await rating(outsider);

      const res = await review(buyer, productId, 4, { comment: '<b>Quick</b> and friendly', revieweeId: outsider.user.id });
      expect(res.statusCode).toBe(201);
      expect(res.body.data.review).toMatchObject({ rating: 4, comment: 'Quick and friendly' });

      const after = await rating(seller);
      expect(after.count).toBe(before.count + 1);
      expect(await rating(outsider)).toEqual(outsiderBefore);
      const row = await prisma.review.findFirst({ where: { productId, reviewerId: buyer.user.id } });
      expect(row.revieweeId).toBe(seller.user.id);

      const back = await review(seller, productId, 5); // the seller reviews the buyer too
      expect(back.statusCode).toBe(201);
      expect((await rating(buyer)).count).toBeGreaterThanOrEqual(1);
    });

    it('allows one review per person per sale, even when sent twice at the same time', async () => {
      const productId = await soldSale(buyer, 'Review duplicate item');
      const [a, b] = await Promise.all([review(buyer, productId, 5), review(buyer, productId, 1)]);
      expect([a.statusCode, b.statusCode].sort()).toEqual([201, 409]);
      expect((await review(buyer, productId, 3)).statusCode).toBe(409);
      expect(await prisma.review.count({ where: { productId, reviewerId: buyer.user.id } })).toBe(1);
    });

    it('validates the rating and the comment', async () => {
      const productId = await soldSale(buyer, 'Review validation item');
      for (const bad of [0, 6, 2.5, 'x']) expect((await review(buyer, productId, bad)).statusCode).toBe(422);
      expect((await review(buyer, productId, 5, { comment: 'a'.repeat(501) })).statusCode).toBe(422);
      expect((await review(buyer, productId, 5, { comment: '   ' })).body.data.review.comment).toBeNull();
    });

    it('keeps the average right when two different sales are reviewed at the same time', async () => {
      const freshSeller = await createUser('fresh_seller');
      const p1 = await soldSale(buyer, 'Review concurrent item 1', freshSeller);
      const p2 = await soldSale(buyer2, 'Review concurrent item 2', freshSeller);
      const [a, b] = await Promise.all([review(buyer, p1, 5), review(buyer2, p2, 2)]);
      expect([a.statusCode, b.statusCode]).toEqual([201, 201]);
      expect(await rating(freshSeller)).toEqual({ avg: 3.5, count: 2 });
    });

    it('calculates the rating only after waiting its turn on the reviewee, so no review is missed', async () => {
      const freshSeller = await createUser('lock_seller');
      const p1 = await soldSale(buyer, 'Review lock item 1', freshSeller);
      const p2 = await soldSale(buyer2, 'Review lock item 2', freshSeller);
      let release;
      const gate = new Promise((resolve) => { release = resolve; });
      // The same lock mode the service takes: it queues the service but still lets a review row be inserted.
      const holder = prisma.$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT id FROM users WHERE id = ${freshSeller.user.id} FOR NO KEY UPDATE`;
          await gate;
        },
        { timeout: 15000 }
      );
      await new Promise((r) => setTimeout(r, 300));

      const pending = review(buyer, p1, 5).then((res) => res);
      await new Promise((r) => setTimeout(r, 800)); // the service is now queued behind the holder
      await prisma.review.create({ data: { productId: p2, reviewerId: buyer2.user.id, revieweeId: freshSeller.user.id, rating: 1 } });

      release();
      await holder;
      expect((await pending).statusCode).toBe(201);
      // Without the explicit lock the average would be taken before the wait and would count only one review.
      expect(await rating(freshSeller)).toEqual({ avg: 3, count: 2 });
    });

    it('lets buyer and seller review each other at the same time without a deadlock', async () => {
      const freshSeller = await createUser('both_seller');
      const freshBuyer = await createUser('both_buyer');
      const productId = await soldSale(freshBuyer, 'Review both sides item', freshSeller);
      let release;
      const gate = new Promise((resolve) => { release = resolve; });
      // Hold both people so each review queues on its lock, then let them go together.
      const holder = prisma.$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT id FROM users WHERE id IN (${freshSeller.user.id}, ${freshBuyer.user.id}) FOR NO KEY UPDATE`;
          await gate;
        },
        { timeout: 15000 }
      );
      await new Promise((r) => setTimeout(r, 300));

      const fromBuyer = review(freshBuyer, productId, 4).then((res) => res);
      const fromSeller = review(freshSeller, productId, 5).then((res) => res);
      await new Promise((r) => setTimeout(r, 800));

      release();
      await holder;
      const [a, b] = await Promise.all([fromBuyer, fromSeller]);
      expect([a.statusCode, b.statusCode]).toEqual([201, 201]);
      expect(await rating(freshSeller)).toEqual({ avg: 4, count: 1 });
      expect(await rating(freshBuyer)).toEqual({ avg: 5, count: 1 });
    });

    it('still lets a sold listing that was deleted afterwards be reviewed', async () => {
      const productId = await soldSale(buyer, 'Review deleted item');
      expect((await request(app).delete(`/api/products/${productId}`).set(auth(seller))).statusCode).toBe(200);
      expect((await review(buyer, productId, 5)).statusCode).toBe(201);
    });
  });

  describe('sale status', () => {
    it('tells each person whether they can review and whether they already did', async () => {
      const productId = await soldSale(buyer, 'Review status item');
      const status = (u) => request(app).get('/api/reviews/sale').query({ productId }).set(auth(u));
      expect((await status(buyer)).body.data).toMatchObject({ canReview: true, review: null });
      expect((await status(outsider)).body.data).toMatchObject({ canReview: false, review: null });
      await review(buyer, productId, 5);
      const after = (await status(buyer)).body.data;
      expect(after.canReview).toBe(false);
      expect(after.review.rating).toBe(5);
      expect((await status(seller)).body.data.canReview).toBe(true);
    });
  });

  describe('reading reviews', () => {
    it('is public, paged, and exposes only the reviewer id, name and picture', async () => {
      const freshSeller = await createUser('list_seller');
      const p1 = await soldSale(buyer, 'Review list item 1', freshSeller);
      const p2 = await soldSale(buyer2, 'Review list item 2', freshSeller);
      await review(buyer, p1, 5, { comment: 'Great' });
      await review(buyer2, p2, 3);

      const res = await request(app).get('/api/reviews').query({ userId: freshSeller.user.id, limit: 1 });
      expect(res.statusCode).toBe(200);
      expect(res.body.data.total).toBe(2);
      expect(res.body.data.reviews).toHaveLength(1);
      const item = res.body.data.reviews[0];
      expect(Object.keys(item.reviewer).sort()).toEqual(['id', 'name', 'profilePictureUrl']);
      expect(JSON.stringify(res.body)).not.toContain(TEST_DOMAIN);

      const page2 = await request(app).get('/api/reviews').query({ userId: freshSeller.user.id, limit: 1, page: 2 });
      expect(page2.body.data.reviews[0].id).not.toBe(item.id);
      expect((await request(app).get('/api/reviews').query({ userId: 'nope' })).statusCode).toBe(422);
    });
  });
});
