import assert from 'node:assert/strict';
import { test } from 'node:test';
import handler from '../api/community.mjs';

const variableNames = [
  'KV_REST_API_URL', 'KV_REST_API_TOKEN', 'KV_REST_API_READ_ONLY_TOKEN',
  'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'ALFALAK_STATS_TOKEN',
];
const kv = { KV_REST_API_URL:'https://kv.example.test', KV_REST_API_TOKEN:'kv-test-secret' };
const legacy = {
  UPSTASH_REDIS_REST_URL:'https://legacy.example.test',
  UPSTASH_REDIS_REST_TOKEN:'legacy-test-secret',
};

async function run(env, options = {}, returnRedis = () => [0, 0, []]) {
  const original = Object.fromEntries(variableNames.map(key => [key, process.env[key]]));
  const fetchOriginal = globalThis.fetch;
  const requests = [];
  const output = {headers:{}};
  try {
    for (const key of variableNames) {
      if (env[key] === undefined) delete process.env[key];
      else process.env[key] = env[key];
    }
    globalThis.fetch = async (url, init) => {
      requests.push({url:String(url), ...init});
      return Response.json({result:returnRedis(JSON.parse(init.body))});
    };
    await handler({method:'GET', url:'/api/community', headers:{}, ...options}, {
      setHeader(key, value) { output.headers[key] = value; },
      status(code) { output.status = code; return this; },
      json(body) { output.body = body; return this; },
    });
    return {output, requests};
  } finally {
    globalThis.fetch = fetchOriginal;
    for (const key of variableNames) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
  }
}

test('uses complete KV credentials first, otherwise the complete legacy pair', async () => {
  const cases = [
    [{...legacy, ...kv}, 'https://kv.example.test/', 'kv-test-secret'],
    [legacy, 'https://legacy.example.test/', 'legacy-test-secret'],
    [{...legacy, KV_REST_API_URL:kv.KV_REST_API_URL}, 'https://legacy.example.test/', 'legacy-test-secret'],
  ];
  for (const [env, url, token] of cases) {
    const {output, requests} = await run(env);
    assert.equal(output.status, 200);
    assert.equal(requests[0].url, url);
    assert.equal(requests[0].headers.Authorization, 'Bearer ' + token);
    assert.equal(requests[0].redirect, 'error');
    assert.equal(output.headers['Cache-Control'], 'no-store');
    assert.deepEqual(output.body, {count:0, average:0, comments:[]});
  }
});

test('rejects unsafe URLs and incomplete or read-only credentials without sending secrets', async () => {
  for (const env of [
    {KV_REST_API_URL:kv.KV_REST_API_URL, KV_REST_API_READ_ONLY_TOKEN:'read-only'},
    {KV_REST_API_URL:kv.KV_REST_API_URL, UPSTASH_REDIS_REST_TOKEN:legacy.UPSTASH_REDIS_REST_TOKEN},
    {...kv, KV_REST_API_URL:'http://kv.example.test'},
    {...kv, KV_REST_API_URL:'https://username:password@kv.example.test'},
  ]) {
    const {output,requests} = await run(env);
    assert.equal(output.status,503);
    assert.equal(requests.length,0);
    assert.doesNotMatch(JSON.stringify(output), /secret|password/);
  }
});

test('owner routes require their own token and Redis errors do not reach clients', async () => {
  const env = {...kv, ALFALAK_STATS_TOKEN:'owner-test-secret'};
  for (const [method,url] of [['GET','/api/community?action=stats'],['DELETE','/api/community?id='+'a'.repeat(32)]]) {
    const denied = await run(env,{method,url,headers:{authorization:'Bearer '+kv.KV_REST_API_TOKEN}});
    assert.equal(denied.output.status,401);
    assert.equal(denied.requests.length,0);
    const allowed = await run(env,{method,url,headers:{authorization:'Bearer owner-test-secret'}},()=>1);
    assert.equal(allowed.output.status,200);
    assert.ok(allowed.requests.length >= 1);
    assert.doesNotMatch(JSON.stringify(allowed.output), /test-secret/);
  }
  const failure = await run(env,{},()=>{throw new Error('kv-test-secret');});
  assert.deepEqual(failure.output.body,{error:'unavailable'});
});
