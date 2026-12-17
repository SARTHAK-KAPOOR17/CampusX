// server/tests/events.test.js
// No broker and no network: kafkajs is mocked, and the call sites are checked by spying on events.publish.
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

const mockSend = jest.fn();
const mockConnect = jest.fn();
const mockKafkaCtor = jest.fn();
const mockProducerFactory = jest.fn();
jest.mock('kafkajs', () => ({
  logLevel: { NOTHING: 0 },
  Kafka: function Kafka(opts) {
    mockKafkaCtor(opts);
    return { producer: () => mockProducerFactory() };
  },
}));

jest.setTimeout(30000);

const app = require('../src/app');
const config = require('../src/config');
const events = require('../src/services/events');
const { handleAuditMessage } = require('../src/services/events/audit');
const { prisma } = require('../src/config/db');
const { seedCategories } = require('../prisma/seed');

const TEST_DOMAIN = '@eventtest.campusx.local';
const STRONG_PASSWORD = 'Password123!';
const flush = () => new Promise((r) => setImmediate(r));

describe('Events Suite', () => {
  const createdEmails = [];
  const auditIds = [];
  let categoryId;
  let seller;
  let buyer;

  const createUser = async (prefix) => {
    const email = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${TEST_DOMAIN}`.toLowerCase();
    createdEmails.push(email);
    const user = await prisma.user.create({
      data: {
        name: `Event ${prefix}`,
        email,
        passwordHash: await bcrypt.hash(STRONG_PASSWORD, 12),
        isActive: true,
        isVerifiedStudent: true,
        collegeEmail: `e_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@chitkara.edu.in`,
        verifiedAt: new Date(),
      },
    });
    const login = await request(app).post('/api/auth/login').send({ email, password: STRONG_PASSWORD });
    return { user, token: login.body.data.accessToken };
  };
  const auth = (u) => ({ Authorization: `Bearer ${u.token}` });

  const draft = async (owner, title) => {
    const res = await request(app)
      .post('/api/products')
      .set(auth(owner))
      .send({ title, description: 'Event test item', price: 1000, condition: 'GOOD', categoryId, saveAsDraft: true });
    return res.body.data.product.id;
  };
  const addImage = async (productId) => {
    const imageId = crypto.randomUUID();
    await prisma.productImage.create({
      data: {
        id: imageId, productId, storageKey: `products/${productId}/${imageId}`, position: 0, isPrimary: true,
        width: 800, height: 600, sizeBytes: 1000, blurDataUrl: 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=',
      },
    });
  };
  const publish = async (owner, title) => {
    const productId = await draft(owner, title);
    await addImage(productId);
    await request(app).post(`/api/products/${productId}/publish`).set(auth(owner));
    return productId;
  };

  let publishSpy;
  const published = (type) => publishSpy.mock.calls.filter(([t]) => t === type);

  beforeAll(async () => {
    await seedCategories(prisma);
    categoryId = (await prisma.category.findFirst({ orderBy: { name: 'asc' } })).id;
    seller = await createUser('seller');
    buyer = await createUser('buyer');
  });

  beforeEach(async () => {
    await events.disconnect(); // drop the cached producer and the retry pause left by the previous test
    mockSend.mockReset().mockResolvedValue([]);
    mockConnect.mockReset().mockResolvedValue();
    mockKafkaCtor.mockReset();
    mockProducerFactory.mockReset().mockImplementation(() => ({ connect: mockConnect, send: mockSend, disconnect: jest.fn(async () => {}) }));
    publishSpy = jest.spyOn(events, 'publish');
  });

  afterEach(() => publishSpy.mockRestore());

  afterAll(async () => {
    config.kafka.enabled = false;
    await prisma.auditEvent.deleteMany({ where: { id: { in: auditIds } } });
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    await prisma.$disconnect();
  });

  describe('publish()', () => {
    it('does nothing, and never builds a Kafka client, while Kafka is off', async () => {
      config.kafka.enabled = false;
      events.publish('offer.accepted', { entityId: 'x' });
      await flush();
      expect(mockKafkaCtor).not.toHaveBeenCalled();
      expect(mockSend).not.toHaveBeenCalled();
    });

    it('sends the event to the topic named after its type, keyed by entity, ids only', async () => {
      config.kafka.enabled = true;
      events.publish('message.sent', { actorId: 'u1', entityId: 'm1', data: { conversationId: 'c1' } });
      await flush();
      await flush();
      expect(mockSend).toHaveBeenCalledTimes(1);
      const { topic, messages } = mockSend.mock.calls[0][0];
      expect(topic).toBe('message.sent');
      expect(messages[0].key).toBe('m1');
      const event = JSON.parse(messages[0].value);
      expect(Object.keys(event).sort()).toEqual(['actorId', 'data', 'entityId', 'eventId', 'occurredAt', 'type']);
      expect(event).toMatchObject({ type: 'message.sent', actorId: 'u1', entityId: 'm1', data: { conversationId: 'c1' } });
      config.kafka.enabled = false;
    });

    it('never throws when building the client throws synchronously', async () => {
      config.kafka.enabled = true;
      mockProducerFactory.mockImplementation(() => { throw new Error('boom'); });
      expect(() => events.publish('listing.created', { entityId: 'p1' })).not.toThrow();
      await flush();
      await flush();
      expect(mockProducerFactory).toHaveBeenCalled();
      config.kafka.enabled = false;
      await events.disconnect();
    });

    it('never throws and never rejects when the broker is down', async () => {
      config.kafka.enabled = true;
      mockSend.mockRejectedValue(new Error('broker down'));
      expect(() => events.publish('listing.created', { entityId: 'p1' })).not.toThrow();
      await flush();
      await flush();
      config.kafka.enabled = false;
      await events.disconnect();
    });
  });

  describe('call sites', () => {
    it('listing.created fires when a listing becomes public, not for a draft', async () => {
      const draftId = await draft(seller, 'Event draft item');
      expect(published('listing.created')).toHaveLength(0);

      await addImage(draftId);
      const res = await request(app).post(`/api/products/${draftId}/publish`).set(auth(seller));
      expect(res.statusCode).toBe(200);
      expect(published('listing.created')).toEqual([
        ['listing.created', { actorId: seller.user.id, entityId: draftId, data: { sellerId: seller.user.id } }],
      ]);
    });

    it('offer.accepted fires after a successful accept, ids only, and not for a failed one', async () => {
      const productId = await publish(seller, 'Event offer item');
      const made = await request(app).post('/api/offers').set(auth(buyer)).send({ productId, amount: 800 });
      const offerId = made.body.data.offer.id;
      expect(published('offer.accepted')).toHaveLength(0);

      const ok = await request(app).patch(`/api/offers/${offerId}/accept`).set(auth(seller));
      expect(ok.statusCode).toBe(200);
      expect(published('offer.accepted')).toEqual([
        ['offer.accepted', {
          actorId: seller.user.id,
          entityId: offerId,
          data: { productId, buyerId: buyer.user.id, sellerId: seller.user.id },
        }],
      ]);

      // The same accept again is a 409 (offer no longer open): it must emit nothing more.
      const again = await request(app).patch(`/api/offers/${offerId}/accept`).set(auth(seller));
      expect([404, 409]).toContain(again.statusCode);
      expect(published('offer.accepted')).toHaveLength(1);
    });

    it('message.sent carries ids only, never the text', async () => {
      const productId = await publish(seller, 'Event chat item');
      const made = await request(app).post('/api/offers').set(auth(buyer)).send({ productId, amount: 700 });
      const conversationId = made.body.data.offer.conversationId;
      publishSpy.mockClear();

      const res = await request(app)
        .post(`/api/chat/conversations/${conversationId}/messages`)
        .set(auth(buyer))
        .send({ body: 'Secret hello text' });
      expect(res.statusCode).toBe(201);
      const [[type, payload]] = published('message.sent');
      expect(type).toBe('message.sent');
      expect(payload).toEqual({
        actorId: buyer.user.id,
        entityId: res.body.data.message.id,
        data: { conversationId, recipientId: seller.user.id },
      });
      expect(JSON.stringify(payload)).not.toContain('Secret hello text');
    });

    it('a broker failure never fails the request', async () => {
      config.kafka.enabled = true;
      mockSend.mockRejectedValue(new Error('broker down'));
      const productId = await draft(seller, 'Event broker down item');
      await addImage(productId);
      const res = await request(app).post(`/api/products/${productId}/publish`).set(auth(seller));
      expect(res.statusCode).toBe(200);
      await flush();
      await flush();
      expect(mockSend).toHaveBeenCalled(); // the event really was attempted, so this is not a silent pass
      config.kafka.enabled = false;
      await events.disconnect();
    });

    it('an accept still succeeds and notifies when the Kafka client throws synchronously', async () => {
      config.kafka.enabled = true;
      mockProducerFactory.mockImplementation(() => { throw new Error('boom'); });
      const productId = await publish(seller, 'Event sync throw item');
      const made = await request(app).post('/api/offers').set(auth(buyer)).send({ productId, amount: 600 });
      const before = await prisma.notification.count({ where: { userId: buyer.user.id, type: 'OFFER' } });
      const res = await request(app).patch(`/api/offers/${made.body.data.offer.id}/accept`).set(auth(seller));
      expect(res.statusCode).toBe(200);
      expect(mockProducerFactory).toHaveBeenCalled();
      expect(await prisma.notification.count({ where: { userId: buyer.user.id, type: 'OFFER' } })).toBe(before + 1);
      config.kafka.enabled = false;
      await events.disconnect();
    });
  });

  describe('audit handler', () => {
    const event = (over = {}) => {
      const id = crypto.randomUUID();
      auditIds.push(id);
      return { eventId: id, type: 'offer.accepted', occurredAt: new Date().toISOString(), actorId: 'u1', entityId: 'o1', data: { productId: 'p1' }, ...over };
    };

    it('stores an event, and a redelivered one only once', async () => {
      const e = event();
      expect(await handleAuditMessage(JSON.stringify(e))).toBe(true);
      expect(await handleAuditMessage(JSON.stringify(e))).toBe(false);
      const rows = await prisma.auditEvent.findMany({ where: { id: e.eventId } });
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ type: 'offer.accepted', actorId: 'u1', entityId: 'o1', data: { productId: 'p1' } });
    });

    it('skips bad JSON, unknown types and wrong shapes without throwing', async () => {
      const before = await prisma.auditEvent.count();
      const bad = [
        'not json',
        '',
        '[]',
        JSON.stringify(event({ type: 'user.registered' })),
        JSON.stringify(event({ eventId: 'not-a-uuid' })),
        JSON.stringify(event({ entityId: '' })),
        JSON.stringify(event({ data: 'text' })),
      ];
      for (const raw of bad) expect(await handleAuditMessage(raw)).toBe(false);
      expect(await prisma.auditEvent.count()).toBe(before);
    });
  });
});
