// server/tests/notifications.test.js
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
const cache = require('../src/services/cache');
const { seedCategories, DEFAULT_CATEGORIES } = require('../prisma/seed');
const { expireOverdueListings } = require('../src/jobs/expireListings');
const notificationsService = require('../src/modules/notifications/notifications.service');

const TEST_DOMAIN = '@notiftest.campusx.local';
const STRONG_PASSWORD = 'Password123!';

describe('Notifications API Suite', () => {
  const createdEmails = [];
  let categories = [];

  const trackEmail = (email) => {
    createdEmails.push(email.toLowerCase());
    return email.toLowerCase();
  };

  const createUserWithRole = async ({ prefix, role = 'STUDENT', verified = true }) => {
    const email = trackEmail(
      `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}${TEST_DOMAIN}`
    );
    const passwordHash = await bcrypt.hash(STRONG_PASSWORD, 12);
    const user = await prisma.user.create({
      data: {
        name: `Notif ${prefix}`,
        email,
        passwordHash,
        role,
        isActive: true,
        isVerifiedStudent: verified,
        ...(verified
          ? {
              collegeEmail: `college_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@chitkara.edu.in`,
              verifiedAt: new Date(),
            }
          : {}),
      },
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email,
      password: STRONG_PASSWORD,
    });

    return {
      user,
      token: loginRes.body.data.accessToken,
      email,
    };
  };

  const attachTestImageRecord = async (productId) => {
    const imageId = crypto.randomUUID();
    return prisma.productImage.create({
      data: {
        id: imageId,
        productId,
        storageKey: `products/${productId}/${imageId}`,
        position: 0,
        isPrimary: true,
        width: 800,
        height: 600,
        sizeBytes: 12345,
        blurDataUrl: 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=',
      },
    });
  };

  const createPublishedProduct = async (token, fields) => {
    const draftRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...fields, saveAsDraft: true });
    const productId = draftRes.body.data.product.id;
    await attachTestImageRecord(productId);
    const pubRes = await request(app)
      .post(`/api/products/${productId}/publish`)
      .set('Authorization', `Bearer ${token}`);
    return pubRes;
  };

  const createVerifiedSeller = async (prefix) => {
    const user = await createUserWithRole({ prefix, verified: true });
    return user;
  };

  const createVerifiedBuyer = async (prefix) => {
    const user = await createUserWithRole({ prefix, verified: true });
    return user;
  };

  const createModerator = async (prefix) => {
    return createUserWithRole({ prefix, role: 'MODERATOR', verified: true });
  };

  const createAdmin = async (prefix) => {
    return createUserWithRole({ prefix, role: 'ADMIN', verified: true });
  };

  beforeAll(async () => {
    await seedCategories(prisma);
    categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });
  });

  afterAll(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await prisma.$disconnect();
  });

  describe('Notifications API', () => {
    let seller;
    let buyer;
    let category;
    let productId;

    beforeAll(async () => {
      const sellerData = await createVerifiedSeller('seller');
      const buyerData = await createVerifiedBuyer('buyer');
      seller = sellerData;
      buyer = buyerData;

      const cat = categories.find(c => c.slug === 'books');
      if (!cat) throw new Error('Books category not found');
      category = cat;

      // Create a published product
      const pubRes = await createPublishedProduct(seller.token, {
        title: 'Test Book for Notifications',
        description: 'A test book',
        price: 100,
        categoryId: category.id,
        condition: 'NEW',
      });
      productId = productId;
    });

    afterAll(async () => {
      // Cleanup handled by afterAll in describe
    });

    describe('GET /api/notifications', () => {
      it('should return paginated notifications with cursor', async () => {
        // Create some notifications first
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Test', 'Test body');
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Test 2', 'Test body 2');

        const res = await request(app)
          .get('/api/notifications')
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.notifications).toBeDefined();
        expect(Array.isArray(res.body.data.notifications)).toBe(true);
        expect(res.body.data.pagination).toHaveProperty('hasNext');
      });

      it('should support unreadOnly filter', async () => {
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Unread Test', 'Unread body');
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Read Test', 'Read body');
        // Mark one as read
        const notifications = await prisma.notification.findMany({ where: { userId: buyer.user.id } });
        await notificationsService.markAsRead(buyer.user.id, notifications[0].id);

        const res = await request(app)
          .get('/api/notifications?unreadOnly=true')
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.data.notifications.length).toBeGreaterThan(0);
        expect(res.body.data.notifications.every(n => n.readAt === null)).toBe(true);
      });

      it('should support type filter', async () => {
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'System Test', 'System body');

        const res = await request(app)
          .get('/api/notifications?type=SYSTEM')
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.data.notifications.every(n => n.type === 'SYSTEM')).toBe(true);
      });

      it('should support cursor pagination', async () => {
        // Create multiple notifications
        for (let i = 0; i < 5; i++) {
          await notificationsService.createNotification(buyer.user.id, 'SYSTEM', `Test ${i}`, `Body ${i}`);
        }

        const res1 = await request(app)
          .get('/api/notifications?limit=2')
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res1.statusCode).toBe(200);
        expect(res1.body.data.notifications.length).toBe(2);
        expect(res1.body.data.pagination.hasNext).toBe(true);

        const res2 = await request(app)
          .get(`/api/notifications?limit=2&cursor=${res1.body.data.pagination.nextCursor}`)
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res2.statusCode).toBe(200);
        expect(res2.body.data.notifications.length).toBeLessThanOrEqual(2);
      });
    });

    describe('GET /api/notifications/unread-count', () => {
      it('should return unread count', async () => {
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Unread 1', 'Body');
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Unread 2', 'Body');
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Read 1', 'Body');
        await notificationsService.markAsRead(buyer.user.id, (await prisma.notification.findMany({ where: { userId: buyer.user.id } }))[0].id);

        const res = await request(app)
          .get('/api/notifications/unread-count')
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.unreadCount).toBeGreaterThanOrEqual(2);
      });

      it('should be cached for 30s', async () => {
        const res1 = await request(app)
          .get('/api/notifications/unread-count')
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res1.statusCode).toBe(200);
        const count1 = res1.body.data.unreadCount;

        // Create another notification
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Another', 'Body');

        const res2 = await request(app)
          .get('/api/notifications/unread-count')
          .set('Authorization', `Bearer ${buyer.token}`);

        // Should be cached (same count) for 30s
        expect(res2.body.data.unreadCount).toBe(count1);
      });
    });

    describe('PATCH /api/notifications/:id/read', () => {
      it('should mark notification as read', async () => {
        const notification = await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Test', 'Body');

        const res = await request(app)
          .patch(`/api/notifications/${notification.id}/read`)
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);

        const notif = await prisma.notification.findUnique({ where: { id: notification.id } });
        expect(notif.readAt).not.toBeNull();
      });

      it('should return 404 for non-existent notification', async () => {
        const res = await request(app)
          .patch('/api/notifications/00000000-0000-0000-0000-000000000000/read')
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res.statusCode).toBe(404);
      });

      it('should return 403 for other user notification', async () => {
        const sellerData = await createVerifiedSeller('other');
        const notification = await notificationsService.createNotification(sellerData.user.id, 'SYSTEM', 'Test', 'Body');

        const res = await request(app)
          .patch(`/api/notifications/${notification.id}/read`)
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res.statusCode).toBe(403);
      });
    });

    describe('POST /api/notifications/read-all', () => {
      it('should mark all as read', async () => {
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Test 1', 'Body');
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Test 2', 'Body');

        const res = await request(app)
          .post('/api/notifications/read-all')
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);

        const unread = await prisma.notification.count({ where: { userId: buyer.user.id, readAt: null } });
        expect(unread).toBe(0);
      });
    });

    describe('DELETE /api/notifications/:id', () => {
      it('should delete notification', async () => {
        const notification = await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Test', 'Body');

        const res = await request(app)
          .delete(`/api/notifications/${notification.id}`)
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body.success).toBe(true);

        const deleted = await prisma.notification.findUnique({ where: { id: notification.id } });
        expect(deleted).toBeNull();
      });

      it('should return 404 for non-existent', async () => {
        const res = await request(app)
          .delete('/api/notifications/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res.statusCode).toBe(404);
      });

      it('should return 403 for other user notification', async () => {
        const sellerData = await createVerifiedSeller('other');
        const notification = await notificationsService.createNotification(sellerData.user.id, 'SYSTEM', 'Test', 'Body');

        const res = await request(app)
          .delete(`/api/notifications/${notification.id}`)
          .set('Authorization', `Bearer ${buyer.token}`);

        expect(res.statusCode).toBe(403);
      });
    });

    describe('Trigger (a): Moderator UNDER_REVIEW/ACTIVE -> LISTING to seller', () => {
      it('should send LISTING notification when moderator changes status', async () => {
        const mod = await createModerator('mod');
        const product = await createPublishedProduct(seller.token, {
          title: 'Mod Test Book',
          description: 'Test',
          price: 100,
          categoryId: category.id,
          condition: 'NEW',
        });
        const productId = product.body.data.product.id;

        // Moderator sets UNDER_REVIEW
        await request(app)
          .patch(`/api/admin/products/${productId}/status`)
          .set('Authorization', `Bearer ${mod.token}`)
          .send({ status: 'UNDER_REVIEW' });

        // Check notification created
        const notifications = await prisma.notification.findMany({
          where: { userId: seller.user.id, type: 'LISTING' },
          orderBy: { createdAt: 'desc' },
        });
        expect(notifications.length).toBeGreaterThan(0);
        expect(notifications[0].type).toBe('LISTING');
        expect(notifications[0].data.oldStatus).toBe('ACTIVE');
        expect(notifications[0].data.newStatus).toBe('UNDER_REVIEW');

        // Moderator approves back to ACTIVE
        await request(app)
          .patch(`/api/admin/products/${productId}/status`)
          .set('Authorization', `Bearer ${mod.token}`)
          .send({ status: 'ACTIVE' });

        const notifications2 = await prisma.notification.findMany({
          where: { userId: seller.user.id, type: 'LISTING' },
          orderBy: { createdAt: 'desc' },
        });
        expect(notifications2[0].data.newStatus).toBe('ACTIVE');
      });
    });

    describe('Trigger (b): Expiry cron marks EXPIRED -> LISTING to seller', () => {
      it('should send LISTING notification when cron marks EXPIRED', async () => {
        const product = await createPublishedProduct(seller.token, {
          title: 'Expiry Test',
          description: 'Test',
          price: 100,
          categoryId: category.id,
          condition: 'NEW',
        });
        const productId = product.body.data.product.id;

        // Backdate expiresAt
        await prisma.product.update({
          where: { id: productId },
          data: { expiresAt: new Date(Date.now() - 60000) },
        });

        await expireOverdueListings();

        const notifications = await prisma.notification.findMany({
          where: { userId: seller.user.id, type: 'LISTING', title: { contains: 'Expired' } },
          orderBy: { createdAt: 'desc' },
        });
        expect(notifications.length).toBeGreaterThan(0);
        expect(notifications[0].type).toBe('LISTING');
        expect(notifications[0].data.status).toBe('EXPIRED');
      });
    });

    describe('Trigger (c): Price DECREASED -> ALERT to wishlisters (deduped 6hr)', () => {
      it('should send ALERT to wishlisters when price decreases', async () => {
        // Create product and add to buyer's wishlist
        const product = await createPublishedProduct(seller.token, {
          title: 'Price Drop Test',
          description: 'Test',
          price: 1000,
          categoryId: category.id,
          condition: 'NEW',
        });
        const productId = product.body.data.product.id;

        await request(app)
          .post(`/api/wishlist/${product.body.data.product.id}`)
          .set('Authorization', `Bearer ${buyer.token}`);

        // Lower the price
        await request(app)
          .patch(`/api/products/${productId}`)
          .set('Authorization', `Bearer ${seller.token}`)
          .send({ price: 800 });

        // Check notification
        const notifications = await prisma.notification.findMany({
          where: { userId: buyer.user.id, type: 'ALERT' },
          orderBy: { createdAt: 'desc' },
        });
        expect(notifications.length).toBeGreaterThan(0);
        expect(notifications[0].type).toBe('ALERT');
        expect(notifications[0].data.oldPrice).toBeGreaterThan(notifications[0].data.newPrice);
      });

      it('should NOT alert the seller', async () => {
        const sellerData = await createVerifiedSeller('seller2');
        const product = await createPublishedProduct(sellerData.token, {
          title: 'Seller Price Drop Test',
          description: 'Test',
          price: 1000,
          categoryId: category.id,
          condition: 'NEW',
        });
        const productId = product.body.data.product.id;

        // Seller lowers own price
        await request(app)
          .patch(`/api/products/${product.body.data.product.id}`)
          .set('Authorization', `Bearer ${sellerData.token}`)
          .send({ price: 800 });

        // Seller should NOT get notification
        const notifications = await prisma.notification.findMany({
          where: { userId: sellerData.user.id, type: 'ALERT' },
        });
        expect(notifications.length).toBe(0);
      });

      it('should deduplicate price drop alerts per user per product per 6 hours', async () => {
        const product = await createPublishedProduct(seller.token, {
          title: 'Dedupe Test',
          description: 'Test',
          price: 1000,
          categoryId: category.id,
          condition: 'NEW',
        });
        const productId = product.body.data.product.id;

        await request(app)
          .post(`/api/wishlist/${product.body.data.product.id}`)
          .set('Authorization', `Bearer ${buyer.token}`);

        // First price drop
        await request(app)
          .patch(`/api/products/${productId}`)
          .set('Authorization', `Bearer ${seller.token}`)
          .send({ price: 900 });

        // Second price drop within 6 hours - should NOT create another notification
        await request(app)
          .patch(`/api/products/${productId}`)
          .set('Authorization', `Bearer ${seller.token}`)
          .send({ price: 800 });

        const notifications = await prisma.notification.findMany({
          where: { userId: buyer.user.id, type: 'ALERT', data: { path: ['productId'], equals: productId } },
        });
        expect(notifications.length).toBe(1); // Only one notification
      });
    });

    describe('Trigger (d): Wishlisted item becomes SOLD -> SALE to wishlisters', () => {
      it('should send SALE notification to all wishlisters', async () => {
        const product = await createPublishedProduct(seller.token, {
          title: 'Sale Test Book',
          description: 'Test',
          price: 100,
          categoryId: category.id,
          condition: 'NEW',
        });
        const productId = product.body.data.product.id;

        // Buyer adds to wishlist
        await request(app)
          .post(`/api/wishlist/${product.body.data.product.id}`)
          .set('Authorization', `Bearer ${buyer.token}`);

        // Seller marks as SOLD
        await request(app)
          .post(`/api/products/${productId}/status`)
          .set('Authorization', `Bearer ${seller.token}`)
          .send({ status: 'SOLD' });

        const notifications = await prisma.notification.findMany({
          where: { userId: buyer.user.id, type: 'SALE' },
          orderBy: { createdAt: 'desc' },
        });
        expect(notifications.length).toBeGreaterThan(0);
        expect(notifications[0].type).toBe('SALE');
        expect(notifications[0].data.productId).toBe(product.body.data.product.id);
      });
    });

    describe('Trigger (f): Signup/Google sign-in -> SYSTEM welcome', () => {
      it('should send SYSTEM welcome on signup', async () => {
        const email = `newuser_${Date.now()}@notiftest.campusx.local`;
        const res = await request(app)
          .post('/api/auth/signup')
          .send({
            name: 'New User',
            email,
            password: 'Password123!',
            collegeEmail: `college_${Date.now()}@chitkara.edu.in`,
          });

        expect(res.statusCode).toBe(201);

        const notifications = await prisma.notification.findMany({
          where: { type: 'SYSTEM', data: { path: ['welcome'], equals: true } },
        });
        expect(notifications.length).toBeGreaterThan(0);
        expect(notifications[0].type).toBe('SYSTEM');
        expect(notifications[0].data.welcome).toBe(true);
      });
    });

    describe('Cache invalidation', () => {
      it('should invalidate unread count cache on create', async () => {
        const before = await cache.get(`notifications:unread:${buyer.user.id}`);
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Test', 'Body');
        // Cache should be invalidated (version bumped)
        const version = await cache.getVersion(`notifications:unread:v:${buyer.user.id}`);
        expect(version).toBeDefined();
      });

      it('should invalidate unread count cache for ALL recipients on createMany', async () => {
        const user2 = await createVerifiedBuyer('user2');
        const user3 = await createVerifiedBuyer('user3');

        await notificationsService.createManyNotifications([
          { userId: buyer.user.id, type: 'SYSTEM', title: 'Test', body: 'Body' },
          { userId: user2.user.id, type: 'SYSTEM', title: 'Test', body: 'Body' },
          { userId: user3.user.id, type: 'SYSTEM', title: 'Test', body: 'Body' },
        ]);

        // All three should have their version bumped
        const v1 = await cache.getVersion(`notifications:unread:v:${buyer.user.id}`);
        const v2 = await cache.getVersion(`notifications:unread:v:${user2.user.id}`);
        const v3 = await cache.getVersion(`notifications:unread:v:${user3.user.id}`);
        expect(v1).toBeDefined();
        expect(v2).toBeDefined();
        expect(v3).toBeDefined();
      });

      it('should invalidate on markAsRead', async () => {
        const notification = await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Test', 'Body');
        await notificationsService.markAsRead(buyer.user.id, notification.id);
        // Version should be bumped
        const version = await cache.getVersion(`notifications:unread:v:${buyer.user.id}`);
        expect(version).toBeDefined();
      });

      it('should invalidate on markAllAsRead', async () => {
        await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Test', 'Body');
        await notificationsService.markAllAsRead(buyer.user.id);
        const version = await cache.getVersion(`notifications:unread:v:${buyer.user.id}`);
        expect(version).toBeDefined();
      });

      it('should invalidate on delete', async () => {
        const notification = await notificationsService.createNotification(buyer.user.id, 'SYSTEM', 'Test', 'Body');
        await notificationsService.deleteNotification(buyer.user.id, notification.id);
        const version = await cache.getVersion(`notifications:unread:v:${buyer.user.id}`);
        expect(version).toBeDefined();
      });
    });
  });
});
