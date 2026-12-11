// International Meteor Organization, Meteor Shower Calendar, Table 5 in each edition.

export const showers = {
  quadrantids:{label:'ควอดแดรนทิดส์', ra:230, dec:49, velocity:41, parent:'ดาวเคราะห์น้อย (196256) 2003 EH₁', active:'28 ธ.ค.–12 ม.ค.', peak:[1,3], zhr:80},
  lyrids:{label:'ไลริดส์', ra:271, dec:34, velocity:49, parent:'ดาวหาง C/1861 G1 (Thatcher)', active:'14–30 เม.ย.', peak:[4,22], zhr:18},
  etaAquariids:{label:'อีตาอควอริดส์', ra:338, dec:-1, velocity:66, parent:'ดาวหาง 1P/Halley', active:'19 เม.ย.–28 พ.ค.', peak:[5,6], zhr:50},
  perseids:{label:'เพอร์เซอิดส์', ra:48, dec:58, velocity:59, parent:'ดาวหาง 109P/Swift–Tuttle', active:'17 ก.ค.–24 ส.ค.', peak:[8,13], zhr:100},
  orionids:{label:'โอไรออนิดส์', ra:95, dec:16, velocity:66, parent:'ดาวหาง 1P/Halley', active:'2 ต.ค.–7 พ.ย.', peak:[10,21], zhr:20},
  leonids:{label:'ลีโอนิดส์', ra:152, dec:22, velocity:71, parent:'ดาวหาง 55P/Tempel–Tuttle', active:'6–30 พ.ย.', peak:[11,17], zhr:15},
  geminids:{label:'เจมินิดส์', ra:112, dec:33, velocity:35, parent:'ดาวเคราะห์น้อย (3200) Phaethon', active:'4–20 ธ.ค.', peak:[12,14], zhr:150},
};


const adjustments2027 = {
  quadrantids:{peak:[1,4],zhr:'80+'},
  lyrids:{peak:[4,23]},
  perseids:{zhr:'110+'},
  orionids:{peak:[10,22]},
  leonids:{peak:[11,18],zhr:'15+'},
};

export function meteorCalendar(year){
  if(year!==2026&&year!==2027) return null;
  const rows=Object.entries(showers).map(([id,row])=>({...row,id,...(year===2027?adjustments2027[id]:null)}));
  return {year, rows, source:`https://www.imo.net/files/meteor-shower/cal${year}.pdf`};
}
