import { readFile, readdir, access } from 'node:fs/promises';

const { entries } = JSON.parse(await readFile('docs/source-license-registry.json', 'utf8'));
const validStatuses = new Set([
  'VERIFIED_PUBLIC_DOMAIN', 'VERIFIED_OPEN_LICENSE', 'VERIFIED_CUSTOM_LICENSE',
  'OWNER_CONFIRMED_PERMISSION', 'REPLACED', 'PENDING_VERIFICATION', 'RESTRICTED', 'REMOVED',
]);
const allowedAsset = /\.(?:avif|gif|jpe?g|png|svg|webp|mp[34]|webm|mov|gltf|glb|hdr|woff2?|ttf|otf|json)$/i;
const registered = new Set(entries.flatMap(row => row.files));
const retired = entries.flatMap(row => row.retiredFiles ?? []);
const retiredReferences = retired.map(file => {
  const escaped = file.slice('dist/'.length).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return [file, new RegExp('(?:^|["\'\x60(=\\s])(?:\\./|/)?' + escaped + '(?=$|["\'\x60)\\s?#])')];
});
const files = (await readdir('dist', {recursive:true, withFileTypes:true}))
  .filter(item => item.isFile())
  .map(item => item.parentPath + '/' + item.name);
const issues = [];

for (const row of entries) {
  if (!row.id || !row.title || !validStatuses.has(row.status)) issues.push('Invalid entry: ' + row.id);
  if (row.status.startsWith('VERIFIED') && (!row.source || !row.attribution || !row.license)) {
    issues.push('Incomplete rights evidence: ' + row.id);
  }
}
for (const file of registered) {
  try { await access(file); }
  catch { issues.push('Registered path missing: ' + file); }
}
for (const file of files) {
  if (allowedAsset.test(file) && !registered.has(file)) issues.push('Unregistered asset: ' + file);
  if (!/\.(?:html|m?js|css|json)$/.test(file) || file.includes('.min.js')) continue;
  const content = await readFile(file,'utf8');
  for (const [old, pattern] of retiredReferences) {
    if (pattern.test(content)) issues.push(file + ' references retired asset ' + old);
  }
}
for (const file of retired) if (files.includes(file)) issues.push('Retired asset still distributed: ' + file);

const pending = entries.filter(row => /^(PENDING_VERIFICATION|RESTRICTED)$/.test(row.status));
const followup = entries.filter(row => row.thirdPartyScope || row.evidence?.includes('notify provider'));
for (const row of [...pending, ...followup]) console.log(row.status + ' review: ' + row.id);
for (const issue of issues) console.error(issue);
const production = process.argv.includes('--release') || process.env.VERCEL_ENV === 'production';
if (production && (pending.length || followup.length)) {
  console.error('Publication is blocked until the remaining rights reviews are recorded in the registry.');
}
if (issues.length || production && (pending.length || followup.length)) process.exitCode = 1;
