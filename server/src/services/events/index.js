// server/src/services/events/index.js
// Fire-and-forget domain events. Never blocks, never throws, never constructs kafkajs when Kafka is off.
const crypto = require('crypto');
const config = require('../../config');
const logger = require('../../utils/logger');

// The topic is the event type.
const EVENT_TYPES = ['listing.created', 'offer.accepted', 'message.sent'];
// After a failed connect, drop events for this long instead of retrying on every request.
const RETRY_AFTER_MS = 30000;

let kafka = null;
let producerPromise = null;
let retryAt = 0;
const warned = new Set();

const warnOnce = (kind, err) => {
  if (warned.has(kind)) return;
  warned.add(kind);
  logger.warn({ err: err && err.message }, `Kafka ${kind} (events are dropped while the broker is unreachable)`);
};

const getKafka = () => {
  if (!kafka) {
    const { Kafka, logLevel } = require('kafkajs'); // lazy: not even loaded when Kafka is off
    kafka = new Kafka({
      clientId: config.kafka.clientId,
      brokers: config.kafka.brokers,
      logLevel: logLevel.NOTHING,
      connectionTimeout: 3000,
      retry: { retries: 2, initialRetryTime: 300 },
    });
  }
  return kafka;
};

const getProducer = () => {
  if (!producerPromise) {
    const producer = getKafka().producer();
    producerPromise = producer.connect().then(() => producer);
  }
  return producerPromise;
};

/**
 * publish('offer.accepted', { actorId, entityId, data })
 * Payload is ids only: the audit log stores whatever is sent, so never put text a user typed in `data`.
 */
const publish = (type, { actorId = null, entityId, data = {} }) => {
  if (!config.kafka.enabled || Date.now() < retryAt) return;
  const event = { eventId: crypto.randomUUID(), type, occurredAt: new Date().toISOString(), actorId, entityId, data };
  // Promise.resolve().then: a synchronous throw while building the client must not escape publish().
  Promise.resolve()
    .then(getProducer)
    .then((producer) => producer.send({ topic: type, messages: [{ key: String(entityId), value: JSON.stringify(event) }] }))
    .catch((err) => {
      producerPromise = null; // reconnect on the next publish after the pause
      retryAt = Date.now() + RETRY_AFTER_MS;
      warnOnce('publish failed', err);
    });
};

const disconnect = async () => {
  const pending = producerPromise;
  producerPromise = null;
  retryAt = 0;
  if (pending) await pending.then((p) => p.disconnect()).catch(() => {});
};

module.exports = { publish, disconnect, EVENT_TYPES };
