export const modelIds = new Set([
  'lunar-eclipse',
  'analemma',
  'seasons',
  'solar-zenith',
  'sun-over-kaaba',
  'lunar-phases',
  'earthshine',
  'full-moon-distance',
  'tides',
  'aurora',
  'halo',
  'twilight',
  'meteor-shower',
  'conjunction',
  'opposition',
  'occultation',
  'planetary-transit',
  'venus-brilliancy',
]);

export async function loadPhenomenonModel(id) {
  if (!modelIds.has(id)) throw new RangeError('Unknown phenomenon');
  const model = await import(`./models/${id}.mjs`);
  return model.default;
}
