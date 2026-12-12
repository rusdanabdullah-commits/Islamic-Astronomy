// Reference nights are individual dates from the linked NASA Science shower profiles.
// A morning UTC anchor defines a repeatable annual estimate, not a measured peak instant.
const nasa = 'https://science.nasa.gov/solar-system/meteors-meteorites/';
export const showers = {
  quadrantids: {label:'ควอดแดรนทิดส์', ra:230, dec:49, parent:'2003 EH₁', velocity:40.4, night:'2027-01-04', slug:'quadrantids'},
  lyrids: {label:'ไลริดส์', ra:271, dec:34, parent:'C/1861 G1 Thatcher', velocity:49, night:'2027-04-22', slug:'lyrids'},
  etaAquariids: {label:'อีตาอควอริดส์', ra:338, dec:-1, parent:'1P/Halley', velocity:65.4, night:'2027-05-06', slug:'eta-aquarids'},
  perseids: {label:'เพอร์เซอิดส์', ra:48, dec:58, parent:'109P/Swift–Tuttle', velocity:59, night:'2027-08-13', slug:'perseids'},
  orionids: {label:'โอไรออนิดส์', ra:95, dec:16, parent:'1P/Halley', velocity:66, night:'2027-10-22', slug:'orionids'},
  leonids: {label:'ลีโอนิดส์', ra:152, dec:22, parent:'55P/Tempel–Tuttle', velocity:69.7, night:'2027-11-17', slug:'leonids'},
  geminids: {label:'เจมินิดส์', ra:112, dec:33, parent:'3200 Phaethon', velocity:35, night:'2026-12-14', slug:'geminids'},
};

export function meteorPeak(A, year, shower) {
  const anchor = new Date(shower.night + 'T06:00:00Z');
  const longitude = A.SunPosition(anchor).elon;
  const start = new Date(Date.UTC(year, anchor.getUTCMonth(), anchor.getUTCDate() - 3));
  return A.SearchSunLongitude(longitude, start, 7);
}

export const showerSource = shower => nasa + shower.slug + '/';
