// Exercise the deployed configuration at build time without recording a visit or feedback.
import handler from '../api/community.mjs';

if (process.env.VERCEL_ENV === 'preview') {
  const response = {
    setHeader() {},
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; },
  };
  await handler({ method: 'GET', url: '/api/community', headers: {} }, response);
  if (response.code !== 200 || !Array.isArray(response.body?.comments)) {
    throw new Error('Preview community Redis read failed: ' + response.code);
  }
  if (!process.env.ALFALAK_STATS_TOKEN?.trim()) {
    throw new Error('Preview owner statistics credential missing');
  }
  console.log('Preview community Redis read succeeded and owner credential is configured.');
}
