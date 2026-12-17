const config = require('../../config');
const logger = require('../../utils/logger');
const { sanitizePlainText } = require('../../utils/sanitize');
const { listCategories } = require('../categories/categories.service');

// Returns {categoryId, name} or null. AI is optional: every failure is null, never an error,
// so the Sell page keeps working with AI off, the service down, or a slow provider.
const suggestCategory = async ({ title, description }) => {
  if (!config.ai.enabled) return null;
  try {
    const categories = (await listCategories()).map(({ id, name }) => ({ id, name }));
    const res = await fetch(`${config.ai.serviceUrl}/categorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Internal-Token': config.ai.token },
      // Only listing text and the category list leave the server: nothing about the user.
      body: JSON.stringify({
        title: sanitizePlainText(title),
        description: sanitizePlainText(description || ''),
        categories,
      }),
      signal: AbortSignal.timeout(config.ai.timeoutMs),
    });
    if (!res.ok) throw new Error(`ai-service status ${res.status}`);
    const { categoryId } = await res.json();
    const match = categories.find((c) => c.id === categoryId);
    return match ? { categoryId: match.id, name: match.name } : null;
  } catch (err) {
    logger.warn({ err: err.name }, 'AI categorize unavailable');
    return null;
  }
};

module.exports = { suggestCategory };
