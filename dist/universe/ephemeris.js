// Astronomy Engine gives J2000 equatorial AU. Convert to J2000 ecliptic
// and map ecliptic north to the renderer's positive Y.
const tilt = 23.4392911 * Math.PI / 180;
const cos = Math.cos(tilt), sin = Math.sin(tilt);
const toScene = ({x,y,z}) => [x, z*cos-y*sin, -(y*cos+z*sin)];
export const firstTime = Date.UTC(1900,0,1);
export const lastTime = Date.UTC(2100,11,31,23,59,59,999);
const day = 86400000;
const radians = Math.PI / 180;
let moonEpoch;
let jupiterMoons;

function halley(date) {
  // JPL SBDB osculating elements, epoch JD 2439875.5 TDB.
  const a = 17.92863504856923, e = .9679359956953211;
  const jd = date.getTime()/day + 2440587.5;
  const tau = 2*Math.PI;
  const mean = (((jd - 2446469.9736161467) / 27728.04608790421) * tau % tau + tau) % tau;
  let eccentric = Math.PI;
  for (let i=0; i<20; i++) eccentric -= (eccentric-e*Math.sin(eccentric)-mean)/(1-e*Math.cos(eccentric));
  const x = a*(Math.cos(eccentric)-e), y = a*Math.sqrt(1-e*e)*Math.sin(eccentric);
  const node = 59.09894720612437*radians, arg = 112.2414314637764*radians, inc = 162.1905300439129*radians;
  const p = x*Math.cos(arg)-y*Math.sin(arg), q = x*Math.sin(arg)+y*Math.cos(arg);
  return [p*Math.cos(node)-q*Math.cos(inc)*Math.sin(node), q*Math.sin(inc),
    -(p*Math.sin(node)+q*Math.cos(inc)*Math.cos(node))];
}

export function relativePosition(id, date) {
  if (id === 'Sun') return [0,0,0];
  if (id === 'Moon') return toScene(Astronomy.GeoMoon(date));
  if (id === 'Halley') return halley(date);
  const galilean = {Io:'io',Europa:'europa',Ganymede:'ganymede',Callisto:'callisto'}[id];
  if (galilean) {
    const epoch = date.getTime();
    if (epoch !== moonEpoch) {
      jupiterMoons = Astronomy.JupiterMoons(date);
      moonEpoch = epoch;
    }
    return toScene(jupiterMoons[galilean]);
  }
  return toScene(Astronomy.HelioVector(id,date));
}

export function visualPosition(vector, real, satellite) {
  const length = Math.hypot(...vector);
  if (real || !length) return vector;
  const factor = satellite ? (length * .95 + .062) / length : length <= 2 ? 1.4 : (2.8 + Math.log(length / 2) * 3.9) / length;
  return vector.map(value=>value*factor);
}

export function spinAngle(body, time) {
  if (!body.spin) return 0;
  return (time / day / body.spin % 1) * 2 * Math.PI;
}
