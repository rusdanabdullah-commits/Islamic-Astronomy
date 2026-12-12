import {
  sin, cos, hypot, PI, deg, vec, n, range, pick, color,
  scene, views,
} from '../phenomena-science.mjs';

export default {
  defaultView:'ground',
  spinner:'travel',
  controls:[range('activity','การรบกวนสนามแม่เหล็ก (กรณีจำลอง)',0,9,3),range('altitude','ความสูงของชั้นเปล่งแสง (กม.)',85,350,115,5),pick('species','ชนิดของตัวเปล่งแสง',[['oxygen','ออกซิเจนอะตอม'],['nitrogen','ไนโตรเจนเชิงโมเลกุล']]),pick('hemisphere','ซีกแม่เหล็ก',[['north','เหนือ'],['south','ใต้']]),pick('field','เส้นสนาม',[['show','แสดง'],['hide','ซ่อน']]),range('travel','ตำแหน่งอนุภาคบนเส้นสนาม',0,100,50),views],
  guide:[['ออกซิเจนชั้นต่ำ',{altitude:115,species:'oxygen'}],['ออกซิเจนชั้นสูง',{altitude:260,species:'oxygen',view:'ground'}],['สนามถูกรบกวนมากขึ้น',{activity:8}]],
  build(s){
    const m=scene('เส้นสนามเป็น dipole เชิงสาธิต วงรีแสงแสดงแนวโน้มขยายสู่ละติจูดต่ำลงเมื่อการรบกวนเพิ่มขึ้น');
    const sign=s.hemisphere==='north'?1:-1;
    const colat=14+2*s.activity;
    const col=s.species==='nitrogen'?0x9f87ff:s.altitude>=195?0xec685e:0x58ec98;
    const flecks=[];
    if(s.view==='space'){
      m.ball([0,0,0],1.18,color.earth,'โลก',{texture:'earth'});
      m.ball([-3.15,.45,0],.37,color.sun,'ดวงอาทิตย์',{unlit:true,texture:'sun'});
      m.light=[-1,0,0];m.atmosphere={center:[0,0,0],radius:1.21,density:.39};
      for(let i=0;i<5;i++) m.line([[-3.6,(i-2)*.22,-.25],[-2.15,(i-2)*.22,-.25]],color.gold,.55);
      m.line([[-1.65,-1.2,0],[-1.9,-.6,0],[-2,0,0],[-1.9,.6,0],[-1.65,1.2,0]],color.guide,.55);
      m.marks.push([[-2,-.68,0],'แนวช็อกจากลมสุริยะ']);
      m.line([[0,-1.26,0],[1.7,-.77,0],[3.45,-.58,0]],color.guide,.55);
      m.line([[0,1.26,0],[1.7,.77,0],[3.45,.58,0]],color.guide,.55);
      m.marks.push([[2.75,-.63,0],'หางสนามแม่เหล็ก']);
      m.line([[0,-2.1,0],[0,2.1,0]],color.guide);
      for(let i=0;i<8;i++){
        const az=i*45;
        const points=Array.from({length:40},(_,j)=>{
          const a=.49+(PI-.98)*j/39;
          return vec(az,sign*(90-deg(a)),2.85*sin(a)**2);
        }).filter(p=>hypot(...p)>1.18);
        if(s.field==='show')m.line(points,0x6cb4c4,.38);
        flecks.push(points[Math.round((points.length-1)*s.travel/100)]);
      }
      m.ball(vec(0,sign*90,1.28),.05,col,'ขั้วแม่เหล็ก',{unlit:true});
    }else{
      m.front=true;m.skyStyle='auroral-night';m.sky=.04;
      m.line([[-3,-.75,0],[3,-.75,0]],color.guide);
      m.marks.push([[0,-.75,0],'ขอบฟ้าเชิงสาธิต']);
    }
    const bottom=[],top=[],strength=[];
    for(let i=0;i<=120;i++){
      const az=i*360/120, phase=i*.18+s.travel*.05;
      const wave=1.5*sin(phase)+.62*cos(i*.54);
      const space=s.view==='space';
      const a=space?vec(az,sign*(90-colat+wave),1.208):[-3+6*i/120,.02+.38*sin(phase)+.075*cos(i*.44),.55*sin(i*.055)];
      const b=space?vec(az+.7,sign*(90-colat+wave+.5),1.22+s.altitude/1120):[a[0]+.09,a[1]+(.52+s.altitude/260)*(.68+.31*cos(i*.72)),a[2]-.16];
      bottom.push(a);top.push(b);
      strength.push((.21+.053*s.activity)*(.60+.40*cos(i*.62+phase)));
      if(i%8===0){
        if(space)m.line([a,b],col,.25);
        if(space)flecks.push(a.map((v,j)=>v+(b[j]-v)*((s.travel+i)%100)/100));
      }
    }
    m.ribbons=[{bottom,top,strength,color:col}];
    if(s.view==='ground'){
      m.ribbons.push({
        bottom:bottom.map(([x,y,z],i)=>[x-.45,y+.21+.1*sin(i*.31),z-.58]),
        top:top.map(([x,y,z],i)=>[x-.45,y+.33+.11*cos(i*.33),z-.62]),
        strength:strength.map(x=>x*.52),
        color:col,
      });
    }
    m.particles=[{points:flecks.filter(Boolean),color:col,size:.055}];
    m.metric('ละติจูดแม่เหล็กกลางแถบในแบบจำลอง',n(sign*(90-colat),0)+'°');
    m.metric('เส้นสเปกตรัมตัวอย่าง',s.species==='nitrogen'?'N₂⁺ ประมาณ 427.8 nm':s.altitude>=195?'O ประมาณ 630.0 nm':'O ประมาณ 557.7 nm');
    m.metric('ความสูงที่เลือก',s.altitude+' กม.');return m;
  },
};
