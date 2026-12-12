// Exercise the deployed configuration at build time without recording a visit or feedback.
import handler from '../api/community.mjs';

const response = {
  setHeader() {},
  status(code) { this.code = code; return this; },
  json(body) { this.body = body; },
};
await handler({ method: 'GET', url: '/api/community', headers: {} }, response);
if (response.code !== 200 || !Array.isArray(response.body?.comments)) {
  throw new Error('Community Redis read failed: ' + response.code);
}
if (!process.env.ALFALAK_STATS_TOKEN?.trim()) {
  throw new Error('Site owner statistics credential missing');
}
await handler({
  method: 'GET',
  url: '/api/community?action=stats',
  headers: {authorization: 'Bearer ' + process.env.ALFALAK_STATS_TOKEN},
}, response);
if (response.code !== 200 || !Number.isInteger(response.body?.today) ||
    !Number.isInteger(response.body?.uniqueBrowsers)) {
  throw new Error('Community owner statistics read failed: ' + response.code);
}
console.log('Community Redis reads succeeded for feedback and owner statistics.');
