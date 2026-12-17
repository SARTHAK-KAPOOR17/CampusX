// server/tests/chat.test.js
const crypto = require('crypto');
const request = require('supertest');
const bcrypt = require('bcryptjs');

jest.mock('../src/services/storage', () => ({
  putObject: jest.fn(async ({ key }) => ({ key })),
  deleteObject: jest.fn(async () => {}),
  deleteObjects: jest.fn(async () => {}),
  listObjects: jest.fn(async () => []),
  getSignedReadUrl: jest.fn(async (key, expiresInSeconds = 900) =>
    key
      ? `https://storage.campusx.test/campusx-media/${key}?X-Amz-Expires=${expiresInSeconds}&X-Amz-Signature=mock`
      : null
  ),
  getPublicUrl: jest.fn((key) => (key ? `https://cdn.campusx.test/${key}` : null)),
  ensureStorageReady: jest.fn(async () => true),
}));

jest.setTimeout(30000);

const app = require('../src/app');
const { prisma } = require('../src/config/db');
const { seedCategories } = require('../prisma/seed');
const http = require('http');
const { io: ioClient } = require('socket.io-client');
const { attachSocket } = require('../src/modules/chat/chat.socket');

const TEST_DOMAIN = '@chattest.campusx.local';
const STRONG_PASSWORD = 'Password123!';

describe('Chat Suite', () => {
  const createdEmails = [];
  let categoryId;
  let seller;
  let buyer;
  let outsider;
  let unverified;

  const createUser = async (prefix, verified = true) => {
    const email = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${TEST_DOMAIN}`.toLowerCase();
    createdEmails.push(email);
    const user = await prisma.user.create({
      data: {
        name: `Chat ${prefix}`,
        email,
        passwordHash: await bcrypt.hash(STRONG_PASSWORD, 12),
        role: 'STUDENT',
        isActive: true,
        isVerifiedStudent: verified,
        ...(verified
          ? { collegeEmail: `c_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@chitkara.edu.in`, verifiedAt: new Date() }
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
      .send({ title, description: 'Chat test item', price: 500, condition: 'GOOD', categoryId, saveAsDraft: true });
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

  const startConv = (user, productId) =>
    request(app).post('/api/chat/conversations').set(auth(user)).send({ productId });

  const send = (user, convId, body) =>
    request(app).post(`/api/chat/conversations/${convId}/messages`).set(auth(user)).send({ body });

  const eventually = async (fn, ms = 2000) => {
    const end = Date.now() + ms;
    let value = await fn();
    while (!value && Date.now() < end) {
      await new Promise((r) => setTimeout(r, 50));
      value = await fn();
    }
    return value;
  };

  const messageNotifications = (userId) => prisma.notification.count({ where: { userId, type: 'MESSAGE' } });

  beforeAll(async () => {
    await seedCategories(prisma);
    categoryId = (await prisma.category.findFirst({ orderBy: { name: 'asc' } })).id;
    seller = await createUser('seller');
    buyer = await createUser('buyer');
    outsider = await createUser('outsider');
    unverified = await createUser('unverified', false);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    await prisma.$disconnect();
  });

  describe('access', () => {
    it('requires login and a verified student', async () => {
      expect((await request(app).get('/api/chat/conversations')).statusCode).toBe(401);
      expect((await request(app).get('/api/chat/conversations').set(auth(unverified))).statusCode).toBe(403);
    });
  });

  describe('starting a conversation', () => {
    it('creates one per product and buyer, returning the same one next time', async () => {
      const productId = await publishProduct(seller, 'Chat item start');
      const first = await startConv(buyer, productId);
      expect(first.statusCode).toBe(200);
      expect(first.body.data.conversation).toMatchObject({ role: 'BUYER', unreadCount: 0 });
      expect(first.body.data.conversation.product.id).toBe(productId);
      expect(first.body.data.conversation.other.id).toBe(seller.user.id);

      const second = await startConv(buyer, productId);
      expect(second.body.data.conversation.id).toBe(first.body.data.conversation.id);
    });

    it('rejects your own listing, drafts and sold listings', async () => {
      const productId = await publishProduct(seller, 'Chat item own');
      expect((await startConv(seller, productId)).statusCode).toBe(400);

      const draft = await request(app).post('/api/products').set(auth(seller))
        .send({ title: 'Chat draft only', saveAsDraft: true });
      expect((await startConv(buyer, draft.body.data.product.id)).statusCode).toBe(404);

      await request(app).post(`/api/products/${productId}/status`).set(auth(seller)).send({ status: 'SOLD' });
      expect((await startConv(buyer, productId)).statusCode).toBe(404);
    });

    it('validates the product id', async () => {
      expect((await startConv(buyer, 'not-a-uuid')).statusCode).toBe(422); // validator
    });
  });

  describe('messages', () => {
    let productId;
    let convId;

    beforeAll(async () => {
      productId = await publishProduct(seller, 'Chat item messages');
      convId = (await startConv(buyer, productId)).body.data.conversation.id;
    });

    it('keeps an empty conversation out of the seller inbox but in the buyer inbox', async () => {
      const sellerList = await request(app).get('/api/chat/conversations').set(auth(seller));
      expect(sellerList.body.data.conversations.find((c) => c.id === convId)).toBeUndefined();
      const buyerList = await request(app).get('/api/chat/conversations').set(auth(buyer));
      expect(buyerList.body.data.conversations.find((c) => c.id === convId)).toBeDefined();
    });

    it('sends, sanitizes and validates message text', async () => {
      const ok = await send(buyer, convId, '<b>Is it available?</b>');
      expect(ok.statusCode).toBe(201);
      expect(ok.body.data.message.body).toBe('Is it available?');

      expect((await send(buyer, convId, '   ')).statusCode).toBe(422); // validator: blank
      expect((await send(buyer, convId, 'a'.repeat(2001))).statusCode).toBe(422); // validator: too long
      expect((await send(buyer, convId, '<script>x</script>')).statusCode).toBe(400); // empty once sanitized
    });

    it('hides conversations from people outside them', async () => {
      expect((await send(outsider, convId, 'hi')).statusCode).toBe(404);
      expect((await request(app).get(`/api/chat/conversations/${convId}/messages`).set(auth(outsider))).statusCode).toBe(404);
      expect((await request(app).patch(`/api/chat/conversations/${convId}/read`).set(auth(outsider))).statusCode).toBe(404);
    });

    it('lists messages newest first with cursor paging', async () => {
      await send(seller, convId, 'Yes, still here');
      await send(buyer, convId, 'Great, tomorrow?');
      const page1 = await request(app).get(`/api/chat/conversations/${convId}/messages?limit=2`).set(auth(buyer));
      expect(page1.body.data.messages.map((m) => m.body)).toEqual(['Great, tomorrow?', 'Yes, still here']);
      expect(page1.body.data.pagination.hasNext).toBe(true);

      const page2 = await request(app)
        .get(`/api/chat/conversations/${convId}/messages?limit=2&cursor=${encodeURIComponent(page1.body.data.pagination.nextCursor)}`)
        .set(auth(buyer));
      expect(page2.body.data.messages.map((m) => m.body)).toEqual(['Is it available?']);
      expect(page2.body.data.pagination.hasNext).toBe(false);
    });

    it('counts unread per conversation and in total, and clears them when read', async () => {
      // seller has 2 unread from the buyer ("Is it available?" and "Great, tomorrow?")
      const inbox = await request(app).get('/api/chat/conversations').set(auth(seller));
      const mine = inbox.body.data.conversations.find((c) => c.id === convId);
      expect(mine.unreadCount).toBe(2);
      expect(mine.role).toBe('SELLER');
      expect(mine.lastMessage.body).toBe('Great, tomorrow?');

      const before = await request(app).get('/api/chat/unread-count').set(auth(seller));
      expect(before.body.data.unreadCount).toBe(2);

      expect((await request(app).patch(`/api/chat/conversations/${convId}/read`).set(auth(seller))).statusCode).toBe(200);
      const after = await request(app).get('/api/chat/unread-count').set(auth(seller));
      expect(after.body.data.unreadCount).toBe(0);

      // the buyer's own unread (the seller's reply) is untouched
      const buyerCount = await request(app).get('/api/chat/unread-count').set(auth(buyer));
      expect(buyerCount.body.data.unreadCount).toBe(1);
    });

    it('still allows messages after the listing is sold', async () => {
      await request(app).post(`/api/products/${productId}/status`).set(auth(seller)).send({ status: 'SOLD' });
      expect((await send(seller, convId, 'Pickup at the library at 5?')).statusCode).toBe(201);
    });
  });

  describe('offline notification', () => {
    it('notifies an offline recipient once per conversation, not once per message', async () => {
      const a = await createUser('offseller');
      const b = await createUser('offbuyer');
      const productId = await publishProduct(a, 'Chat item offline');
      const convId = (await startConv(b, productId)).body.data.conversation.id;

      await send(b, convId, 'first');
      expect(await eventually(async () => (await messageNotifications(a.user.id)) === 1)).toBe(true);
      await send(b, convId, 'second');
      await new Promise((r) => setTimeout(r, 300));
      expect(await messageNotifications(a.user.id)).toBe(1);
    });
  });

  describe('Socket.IO push', () => {
    let httpServer;
    let io;
    let url;
    const clients = [];

    const connect = (token) =>
      new Promise((resolve) => {
        const socket = ioClient(url, { auth: token ? { token } : {}, transports: ['websocket'], reconnection: false });
        clients.push(socket);
        socket.on('connect', () => resolve({ socket, error: null }));
        socket.on('connect_error', (error) => resolve({ socket, error }));
      });

    const nextEvent = (socket, event) => new Promise((resolve) => socket.once(event, resolve));

    beforeAll(async () => {
      httpServer = http.createServer(app);
      io = attachSocket(httpServer);
      await new Promise((resolve) => httpServer.listen(0, resolve));
      url = `http://127.0.0.1:${httpServer.address().port}`;
    });

    afterAll(async () => {
      clients.forEach((c) => c.disconnect());
      await new Promise((resolve) => io.close(resolve)); // also closes httpServer
    });

    it('rejects a missing token, a bad token and an unverified user', async () => {
      expect((await connect(null)).error.message).toMatch(/Authentication required/);
      expect((await connect('garbage')).error.message).toMatch(/Invalid or expired/);
      expect((await connect(unverified.token)).error.message).toMatch(/Verified student/);
    });

    it('pushes new messages to both people and skips the offline notification for an online recipient', async () => {
      const productId = await publishProduct(seller, 'Chat item socket');
      const convId = (await startConv(buyer, productId)).body.data.conversation.id;

      const sellerConn = await connect(seller.token);
      const buyerConn = await connect(buyer.token);
      expect(sellerConn.error).toBeNull();
      expect(buyerConn.error).toBeNull();

      const notifsBefore = await messageNotifications(seller.user.id);
      const sellerGot = nextEvent(sellerConn.socket, 'message:new');
      const buyerGot = nextEvent(buyerConn.socket, 'message:new');
      const res = await send(buyer, convId, 'Live hello');

      const [toSeller, toBuyer] = await Promise.all([sellerGot, buyerGot]);
      expect(toSeller.conversationId).toBe(convId);
      expect(toSeller.message.id).toBe(res.body.data.message.id);
      expect(toBuyer.message.body).toBe('Live hello');

      await new Promise((r) => setTimeout(r, 300));
      expect(await messageNotifications(seller.user.id)).toBe(notifsBefore);
    });
  });
});
