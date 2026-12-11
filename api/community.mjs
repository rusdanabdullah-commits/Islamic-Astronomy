import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const keys = {
  messages: 'alfalak:feedback:messages',
  order: 'alfalak:feedback:order',
  stars: 'alfalak:feedback:stars',
  visitors: 'alfalak:visitors:all',
};
const recentFeedback = `
  local ids = redis.call('ZREVRANGE', KEYS[1], 0, 49)
  local messages = {}
  for _, id in ipairs(ids) do
    local value = redis.call('HGET', KEYS[2], id)
    if value then table.insert(messages, value) end
  end
  return {redis.call('ZCARD', KEYS[1]), tonumber(redis.call('GET', KEYS[3])) or 0, messages}
`;
const saveFeedback = `
  if redis.call('HEXISTS', KEYS[3], ARGV[1]) == 1 then return 1 end
  for i=1,2 do
    local count = redis.call('INCR', KEYS[i])
    if count == 1 then redis.call('EXPIRE', KEYS[i], 60) end
    if count > 3 then return 0 end
  end
  redis.call('HSET', KEYS[3], ARGV[1], ARGV[2])
  redis.call('ZADD', KEYS[4], ARGV[3], ARGV[1])
  redis.call('INCRBY', KEYS[5], ARGV[4])
  return 1
`;
const removeFeedback = `
  local message = redis.call('HGET', KEYS[1], ARGV[1])
  if not message then return 0 end
  redis.call('HDEL', KEYS[1], ARGV[1])
  redis.call('ZREM', KEYS[2], ARGV[1])
  redis.call('DECRBY', KEYS[3], cjson.decode(message).rating)
  return 1
`;
const browserToken = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function privateId(value) {
  return createHmac('sha256', process.env.UPSTASH_REDIS_REST_TOKEN).update(value).digest('hex');
}

function anonymousId(value) {
  return createHash('sha256').update(value).digest('hex');
}

async function redis(command) {
  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.UPSTASH_REDIS_REST_TOKEN,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(4500),
  });
  if (!response.ok) throw new Error('Redis unavailable');
  const payload = await response.json();
  if (payload.error) throw new Error('Redis command rejected');
  return payload.result;
}

function ownerRequest(req) {
  const secret = process.env.ALFALAK_STATS_TOKEN;
  if (!secret) return false;
  const supplied = Buffer.from(req.headers.authorization || '');
  const expected = Buffer.from('Bearer ' + secret);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const mode = new URL(req.url, 'http://localhost').searchParams.get('action');
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return res.status(503).json({error:'unconfigured'});
  }

  try {
    if (req.method === 'GET' && mode === 'stats') {
      if (!ownerRequest(req)) return res.status(401).json({error:'unauthorized'});
      const day = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date());
      const [uniqueBrowsers, today] = await Promise.all([
        redis(['PFCOUNT', keys.visitors]), redis(['PFCOUNT', keys.visitors + ':' + day]),
      ]);
      return res.status(200).json({uniqueBrowsers, today, day, timeZone:'Asia/Bangkok'});
    }
    if (req.method === 'GET') {
      const [count, stars, messages] = await redis(['EVAL', recentFeedback, 3, keys.order, keys.messages, keys.stars]);
      return res.status(200).json({count, average:count ? stars / count : 0, comments:messages.map(JSON.parse)});
    }
    if (req.method === 'DELETE') {
      if (!ownerRequest(req)) return res.status(401).json({error:'unauthorized'});
      const id = new URL(req.url, 'http://localhost').searchParams.get('id');
      if (!id || !/^[a-f0-9]{32}$/.test(id)) return res.status(400).json({error:'invalid'});
      const removed = await redis(['EVAL', removeFeedback, 3, keys.messages, keys.order, keys.stars, id]);
      return res.status(200).json({removed:Boolean(removed)});
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow','GET, POST, DELETE');
      return res.status(405).json({error:'method'});
    }
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) {
      return res.status(403).json({error:'origin'});
    }
    if (!req.headers['content-type']?.startsWith('application/json')) {
      return res.status(415).json({error:'content-type'});
    }
    const body = req.body;
    if (typeof body?.browser !== 'string' || !browserToken.test(body.browser)) {
      return res.status(400).json({error:'invalid'});
    }
    const browser = anonymousId('browser:' + body.browser);
    if (mode === 'visit') {
      const day = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date());
      const dailyKey = keys.visitors + ':' + day;
      await redis(['EVAL', "redis.call('PFADD', KEYS[1], ARGV[1]); redis.call('PFADD', KEYS[2], ARGV[1]); redis.call('EXPIRE', KEYS[2], 34560000); return 1", 2, keys.visitors, dailyKey, browser]);
      return res.status(200).json({ok:true});
    }
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!name || name.length > 45 || !message || message.length > 1000 ||
        !Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5 ||
        typeof body.request !== 'string' || !browserToken.test(body.request)) {
      return res.status(400).json({error:'invalid'});
    }
    const id = anonymousId(browser + ':' + body.request).slice(0,32);
    const timestamp = Date.now();
    const comment = {id, name, message, rating:body.rating, date:new Date(timestamp).toISOString()};
    const network = req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'];
    const networkKey = network ? privateId('network:' + network.split(',')[0].trim()) : browser;
    const result = await redis(['EVAL', saveFeedback, 5, 'alfalak:rate:browser:' + browser,
      'alfalak:rate:network:' + networkKey, keys.messages, keys.order, keys.stars,
      id, JSON.stringify(comment), timestamp, body.rating]);
    if (!result) {
      res.setHeader('Retry-After', '60');
      return res.status(429).json({error:'rate'});
    }
    return res.status(201).json({ok:true});
  } catch {
    return res.status(503).json({error:'unavailable'});
  }
}
