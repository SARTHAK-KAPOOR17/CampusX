// server/src/services/events/audit.js
// Turns one Kafka message into one AuditEvent row. Kafka delivers at least once, so inserts are idempotent.
const { prisma } = require('../../config/db');
const logger = require('../../utils/logger');
const { EVENT_TYPES } = require('./index');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A message that can never be processed is logged and skipped: a handler that throws would be retried forever.
const handleAuditMessage = async (raw) => {
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    logger.warn('Skipping audit message: not JSON');
    return false;
  }
  const ok =
    event &&
    typeof event.eventId === 'string' && UUID.test(event.eventId) &&
    EVENT_TYPES.includes(event.type) &&
    typeof event.entityId === 'string' && event.entityId.length > 0 && event.entityId.length <= 100 &&
    (event.actorId === null || event.actorId === undefined || typeof event.actorId === 'string') &&
    (event.data === undefined || (event.data !== null && typeof event.data === 'object' && !Array.isArray(event.data)));
  if (!ok) {
    logger.warn('Skipping audit message: unexpected shape');
    return false;
  }
  const occurredAt = Date.parse(event.occurredAt);
  const { count } = await prisma.auditEvent.createMany({
    data: [{
      id: event.eventId,
      type: event.type,
      actorId: event.actorId || null,
      entityId: event.entityId,
      data: event.data || {},
      createdAt: Number.isNaN(occurredAt) ? undefined : new Date(occurredAt),
    }],
    skipDuplicates: true,
  });
  return count === 1;
};

module.exports = { handleAuditMessage };
