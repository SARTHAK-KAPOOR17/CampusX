// server/src/services/events/consumer.js
// Runs inside the server process (modular monolith), only when ENABLE_KAFKA=true. Started from index.js, never app.js.
const config = require('../../config');
const logger = require('../../utils/logger');
const { EVENT_TYPES } = require('./index');
const { handleAuditMessage } = require('./audit');

const RETRY_MS = 30000;
let consumer = null;
let timer = null;
let stopped = false;

const start = async () => {
  const { Kafka, logLevel } = require('kafkajs');
  const kafka = new Kafka({
    clientId: `${config.kafka.clientId}-audit`,
    brokers: config.kafka.brokers,
    logLevel: logLevel.NOTHING,
    connectionTimeout: 3000,
    retry: { retries: 5, restartOnFailure: async () => !stopped },
  });

  // Create the topics ourselves so nothing depends on broker auto-creation. "Already exists" is not an error.
  const admin = kafka.admin();
  await admin.connect();
  await admin.createTopics({ topics: EVENT_TYPES.map((topic) => ({ topic, numPartitions: 1 })) });
  await admin.disconnect();

  consumer = kafka.consumer({ groupId: config.kafka.groupId }); // fixed group: a restart resumes where it stopped
  await consumer.connect();
  for (const topic of EVENT_TYPES) await consumer.subscribe({ topic, fromBeginning: true });
  await consumer.run({
    eachMessage: async ({ message }) => {
      await handleAuditMessage(message.value ? message.value.toString() : '');
    },
  });
  logger.info({ brokers: config.kafka.brokers }, 'Kafka audit consumer running');
};

// Never blocks boot and never throws: if the broker is down, try again later.
const startConsumer = () => {
  stopped = false;
  start().catch((err) => {
    logger.warn({ err: err.message }, `Kafka audit consumer not running, retrying in ${RETRY_MS / 1000}s`);
    if (!stopped) {
      timer = setTimeout(startConsumer, RETRY_MS);
      timer.unref();
    }
  });
};

const stopConsumer = async () => {
  stopped = true;
  clearTimeout(timer);
  if (consumer) await consumer.disconnect().catch(() => {});
  consumer = null;
};

module.exports = { startConsumer, stopConsumer };
