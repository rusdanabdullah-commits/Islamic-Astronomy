importScripts('astronomy.browser.min.js', 'observing.js');

const cellDegrees = 5;
self.onmessage = ({data: {date, criterion}}) => {
  const grid = [];
  const conjunctions = mapConjunctions(date);
  for (let lat = 90 - cellDegrees / 2; lat > -90; lat -= cellDegrees) {
    const row = [];
    for (let lon = -180 + cellDegrees / 2; lon < 180; lon += cellDegrees) {
      row.push(mapCrescentZone(date, lat, lon, conjunctions, criterion));
    }
    grid.push(row);
  }
  self.postMessage({date, criterion, grid});
};
