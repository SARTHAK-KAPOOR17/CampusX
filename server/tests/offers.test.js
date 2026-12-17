// server/tests/offers.test.js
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
const { releaseExpiredHolds } = require('../src/modules/offers/offers.service');

const TEST_DOMAIN = '@offertest.campusx.local';
const STRONG_PASSWORD = 'Password123!';

describe('Offers Suite', () => {
  const createdEmails = [];
  let categoryId;
  let seller;
  let buyer;
  let buyer2;
  let outsider;
  let unverified;
  let moderator;

  const createUser = async (prefix, verified = true, role = 'STUDENT') => {
    const email = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${TEST_DOMAIN}`.toLowerCase();
    createdEmails.push(email);
    const user = await prisma.user.create({
      data: {
        name: `Offer ${prefix}`,
        email,
        passwordHash: await bcrypt.hash(STRONG_PASSWORD, 12),
        role,
        isActive: true,
        isVerifiedStudent: verified,
        ...(verified
          ? { collegeEmail: `o_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@chitkara.edu.in`, verifiedAt: new Date() }
          : {}),
      },
    });
    const login = await request(app).post('/api/auth/login').send({ email, password: STRONG_PASSWORD });
    return { user, token: login.body.data.accessToken };
  };

  const auth = (u) => ({ Authorization: `Bearer ${u.token}` });

  const publishProduct = async (owner, title, extra = {}) => {
    const draft = await request(app)
      .post('/api/products')
      .set(auth(owner))
      .send({ title, description: 'Offer test item', price: 1000, condition: 'GOOD', categoryId, saveAsDraft: true, ...extra });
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

  const offer = (user, productId, amount) => request(app).post('/api/offers').set(auth(user)).send({ productId, amount });
  const act = (user, id, verb) => request(app).patch(`/api/offers/${id}/${verb}`).set(auth(user));
  const counter = (user, id, amount) => request(app).post(`/api/offers/${id}/counter`).set(auth(user)).send({ amount });
  const productStatus = async (id) => (await prisma.product.findUnique({ where: { id } })).status;
  const setStatus = (user, id, status) => request(app).post(`/api/products/${id}/status`).set(auth(user)).send({ status });
  const offerNotifications = (userId) => prisma.notification.count({ where: { userId, type: 'OFFER' } });

  beforeAll(async () => {
    await seedCategories(prisma);
    categoryId = (await prisma.category.findFirst({ orderBy: { name: 'asc' } })).id;
    seller = await createUser('seller');
    buyer = await createUser('buyer');
    buyer2 = await createUser('buyer2');
    outsider = await createUser('outsider');
    unverified = await createUser('unverified', false);
    moderator = await createUser('moderator', true, 'MODERATOR');
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    await prisma.$disconnect();
  });

  describe('making an offer', () => {
    it('needs login and a verified student', async () => {
      const productId = await publishProduct(seller, 'Offer access item');
      expect((await request(app).post('/api/offers').send({ productId, amount: 500 })).statusCode).toBe(401);
      expect((await offer(unverified, productId, 500)).statusCode).toBe(403);
    });

    it('creates a pending offer, opens the chat thread and tells the seller', async () => {
      const productId = await publishProduct(seller, 'Offer create item');
      const before = await offerNotifications(seller.user.id);
      const res = await offer(buyer, productId, 800);
      expect(res.statusCode).toBe(201);
      expect(res.body.data.offer).toMatchObject({ amount: 800, status: 'PENDING', proposedBy: 'BUYER', buyerId: buyer.user.id });
      expect(res.body.data.offer.conversationId).toBeTruthy();
      expect(await offerNotifications(seller.user.id)).toBe(before + 1);
      const inbox = await request(app).get('/api/chat/conversations').set(auth(seller));
      expect(inbox.body.data.conversations.some((c) => c.id === res.body.data.offer.conversationId)).toBe(true);
    });

    it('rejects bad amounts, own listings, above-asking offers and non-negotiable listings', async () => {
      const productId = await publishProduct(seller, 'Offer rules item');
      expect((await offer(buyer, productId, 0)).statusCode).toBe(422);
      expect((await offer(buyer, productId, 10.555)).statusCode).toBe(422);
      expect((await offer(buyer, productId, 'abc')).statusCode).toBe(422);
      expect((await offer(seller, productId, 500)).statusCode).toBe(400);
      expect((await offer(buyer, productId, 1001)).statusCode).toBe(400);

      const fixed = await publishProduct(seller, 'Offer fixed price item', { isNegotiable: false });
      expect((await offer(buyer, fixed, 500)).statusCode).toBe(409);
    });

    it('allows one open offer per buyer, even when sent at the same time', async () => {
      const productId = await publishProduct(seller, 'Offer duplicate item');
      const [a, b] = await Promise.all([offer(buyer, productId, 700), offer(buyer, productId, 710)]);
      expect([a.statusCode, b.statusCode].sort()).toEqual([201, 409]);
    });

    it('shows the offers only to the two people in the conversation', async () => {
      const productId = await publishProduct(seller, 'Offer visibility item');
      const made = await offer(buyer, productId, 600);
      const conversationId = made.body.data.offer.conversationId;
      const asSeller = await request(app).get('/api/offers').query({ conversationId }).set(auth(seller));
      expect(asSeller.statusCode).toBe(200);
      expect(asSeller.body.data.offers).toHaveLength(1);
      expect((await request(app).get('/api/offers').query({ conversationId }).set(auth(buyer))).statusCode).toBe(200);
      expect((await request(app).get('/api/offers').query({ conversationId }).set(auth(outsider))).statusCode).toBe(404);
    });
  });

  describe('responding', () => {
    it('lets only the seller respond to a buyer offer and only the buyer to a counter', async () => {
      const productId = await publishProduct(seller, 'Offer respond item');
      const made = (await offer(buyer, productId, 600)).body.data.offer;
      expect((await act(buyer, made.id, 'accept')).statusCode).toBe(403);
      expect((await act(outsider, made.id, 'accept')).statusCode).toBe(404);
      expect((await counter(buyer, made.id, 700)).statusCode).toBe(403);

      const countered = await counter(seller, made.id, 800);
      expect(countered.statusCode).toBe(201);
      const counterOffer = countered.body.data.offer;
      expect(counterOffer).toMatchObject({ proposedBy: 'SELLER', amount: 800, parentOfferId: made.id, status: 'PENDING' });
      expect((await prisma.offer.findUnique({ where: { id: made.id } })).status).toBe('COUNTERED');

      expect((await act(seller, counterOffer.id, 'accept')).statusCode).toBe(403);
      expect((await counter(buyer, counterOffer.id, 700)).statusCode).toBe(409);
      expect((await act(seller, made.id, 'decline')).statusCode).toBe(409); // already countered

      expect((await act(buyer, counterOffer.id, 'decline')).body.data.offer.status).toBe('DECLINED');
    });

    it('lets the proposer withdraw, and nobody else', async () => {
      const productId = await publishProduct(seller, 'Offer withdraw item');
      const made = (await offer(buyer, productId, 600)).body.data.offer;
      expect((await act(seller, made.id, 'withdraw')).statusCode).toBe(403);
      expect((await act(buyer, made.id, 'withdraw')).body.data.offer.status).toBe('WITHDRAWN');
      expect((await act(buyer, made.id, 'withdraw')).statusCode).toBe(409);
      expect((await offer(buyer, productId, 650)).statusCode).toBe(201); // a new offer is possible again
    });
  });

  describe('accepting and the hold', () => {
    it('reserves the listing, sets the hold and declines the other open offers', async () => {
      const productId = await publishProduct(seller, 'Offer accept item');
      const first = (await offer(buyer, productId, 900)).body.data.offer;
      const second = (await offer(buyer2, productId, 950)).body.data.offer;

      const res = await act(seller, first.id, 'accept');
      expect(res.statusCode).toBe(200);
      expect(res.body.data.offer.status).toBe('ACCEPTED');
      expect(new Date(res.body.data.offer.holdUntil).getTime()).toBeGreaterThan(Date.now() + 47 * 3600 * 1000);
      expect(await productStatus(productId)).toBe('RESERVED');
      expect((await prisma.offer.findUnique({ where: { id: second.id } })).status).toBe('DECLINED');
      expect((await offer(outsider, productId, 500)).statusCode).toBe(404); // no more offers while reserved
    });

    it('lets only one of two simultaneous accepts win', async () => {
      const productId = await publishProduct(seller, 'Offer race item');
      const a = (await offer(buyer, productId, 900)).body.data.offer;
      const b = (await offer(buyer2, productId, 950)).body.data.offer;

      const [ra, rb] = await Promise.all([act(seller, a.id, 'accept'), act(seller, b.id, 'accept')]);
      expect([ra.statusCode, rb.statusCode].sort()).toEqual([200, 409]);
      expect(await productStatus(productId)).toBe('RESERVED');
      const accepted = await prisma.offer.count({ where: { productId, status: 'ACCEPTED' } });
      expect(accepted).toBe(1);
    });

    it('frees the listing when the hold runs out', async () => {
      const productId = await publishProduct(seller, 'Offer hold expiry item');
      const made = (await offer(buyer, productId, 900)).body.data.offer;
      await act(seller, made.id, 'accept');
      await prisma.offer.update({ where: { id: made.id }, data: { holdUntil: new Date(Date.now() - 1000) } });

      const result = await releaseExpiredHolds();
      expect(result.released).toBeGreaterThanOrEqual(1);
      expect(await productStatus(productId)).toBe('ACTIVE');
      expect((await prisma.offer.findUnique({ where: { id: made.id } })).status).toBe('EXPIRED');
    });

    it('never changes a listing that was sold or already released by hand', async () => {
      const sold = await publishProduct(seller, 'Offer hold sold item');
      const soldOffer = (await offer(buyer, sold, 900)).body.data.offer;
      await act(seller, soldOffer.id, 'accept');
      expect((await setStatus(seller, sold, 'SOLD')).statusCode).toBe(200);
      await prisma.offer.update({ where: { id: soldOffer.id }, data: { holdUntil: new Date(Date.now() - 1000) } });
      await releaseExpiredHolds();
      expect(await productStatus(sold)).toBe('SOLD');
      expect((await prisma.offer.findUnique({ where: { id: soldOffer.id } })).status).toBe('ACCEPTED'); // the winning offer stays

      const manual = await publishProduct(seller, 'Offer hold manual item');
      const manualOffer = (await offer(buyer, manual, 900)).body.data.offer;
      await act(seller, manualOffer.id, 'accept');
      expect((await setStatus(seller, manual, 'ACTIVE')).statusCode).toBe(200);
      expect((await prisma.offer.findUnique({ where: { id: manualOffer.id } })).status).toBe('EXPIRED');
      // reserved again by hand for someone else: the old, expired hold must not free it
      expect((await setStatus(seller, manual, 'RESERVED')).statusCode).toBe(200);
      await prisma.offer.update({ where: { id: manualOffer.id }, data: { holdUntil: new Date(Date.now() - 1000) } });
      await releaseExpiredHolds();
      expect(await productStatus(manual)).toBe('RESERVED');
    });

    it('does not let an old hold free a listing a moderator reviewed and the seller reserved again', async () => {
      const productId = await publishProduct(seller, 'Offer hold moderator item');
      const first = (await offer(buyer, productId, 900)).body.data.offer;
      await act(seller, first.id, 'accept');
      const review = (status) =>
        request(app).patch(`/api/admin/products/${productId}/status`).set(auth(moderator)).send({ status });
      expect((await review('UNDER_REVIEW')).statusCode).toBe(200);
      expect((await review('ACTIVE')).statusCode).toBe(200);
      expect((await prisma.offer.findUnique({ where: { id: first.id } })).status).toBe('EXPIRED');

      const second = (await offer(buyer2, productId, 950)).body.data.offer;
      await act(seller, second.id, 'accept');
      await prisma.offer.update({ where: { id: first.id }, data: { holdUntil: new Date(Date.now() - 1000) } });
      await releaseExpiredHolds();
      expect(await productStatus(productId)).toBe('RESERVED');
      expect((await prisma.offer.findUnique({ where: { id: second.id } })).status).toBe('ACCEPTED');
    });

    it('leaves a deleted listing alone', async () => {
      const productId = await publishProduct(seller, 'Offer hold deleted item');
      const made = (await offer(buyer, productId, 900)).body.data.offer;
      await act(seller, made.id, 'accept');
      expect((await request(app).delete(`/api/products/${productId}`).set(auth(seller))).statusCode).toBe(200);
      await prisma.offer.update({ where: { id: made.id }, data: { holdUntil: new Date(Date.now() - 1000) } });
      await releaseExpiredHolds();
      expect(await productStatus(productId)).toBe('RESERVED');
    });
  });
});
