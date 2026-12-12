// Read-only checks. A database outage during a production build should not take
// the educational site offline. Runtime requests still report their real status.
import handler from '../api/community.mjs';

async function read(action, headers = {}) {
  const response = {
    setHeader() {},
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; },
  };
  await handler({method:'GET', url:'/api/community' + action, headers}, response);
  return response;
}

const issues = [];
function check(response, label, valid) {
  if (response.code === 200 && valid(response.body)) return;
  const reason = response.body?.error === 'unconfigured'
    ? 'Redis REST URL and write token are missing or incomplete in this environment'
    : 'Redis read or response validation failed';
  issues.push(label + ': ' + reason + ' (HTTP ' + response.code + ')');
}

const feedback = await read('');
check(feedback, 'Feedback', body => Array.isArray(body?.comments));

const token = process.env.ALFALAK_STATS_TOKEN;
if (token?.trim()) {
  const stats = await read('?action=stats', {authorization:'Bearer ' + token});
  check(stats, 'Owner statistics', body =>
    Number.isInteger(body?.today) && Number.isInteger(body?.uniqueBrowsers));
} else {
  issues.push('ALFALAK_STATS_TOKEN is missing in this environment');
}

if (issues.length) {
  for (const issue of issues) console.warn('[community] ' + issue);
  if (!(process.env.VERCEL_ENV === 'production' && process.argv.includes('--build'))) {
    process.exitCode = 1;
  }
} else {
  console.log('Redis reads succeeded for feedback and owner statistics.');
}
