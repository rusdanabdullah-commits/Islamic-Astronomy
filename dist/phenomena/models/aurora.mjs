import {
  sin, cos, hypot, PI, deg, vec, n, range, pick, color,
  scene, views,
} from '../phenomena-science.mjs';

export default {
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
      m.ball([-3.15,.45,0],.37,color.sun,'ลมสุริยะจากทิศดวงอาทิตย์',{unlit:true});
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
      m.front=true;
      m.line([[-3,-.75,0],[3,-.75,0]],color.guide);
      m.marks.push([[0,-.75,0],'ขอบฟ้าเชิงสาธิต']);
    }
    for(let i=0;i<84;i++){
      const az=i*360/84, w=1.45*sin(i*.36)+.55*cos(i*.77);
      const a=s.view==='space'?vec(az,sign*(90-colat+w),1.21):[-3+6*i/83,.1+.28*sin(i*.15),.25*sin(i*.24)];
      const b=s.view==='space'?vec(az+.8,sign*(90-colat+w+.8),1.23+s.altitude/1100):[a[0]+.09,a[1]+(s.altitude/140)*(.6+.35*cos(i*.8)),a[2]-.1];
      m.line([a,b],col,.3+.45*(1+cos(i*.73))/2);
      if(i%2===0)flecks.push(a.map((v,j)=>v+(b[j]-v)*((s.travel+i)%100)/100));
    }
    m.particles=[{points:flecks.filter(Boolean),color:col,size:.055}];
    m.metric('ละติจูดแม่เหล็กกลางแถบในแบบจำลอง',n(sign*(90-colat),0)+'°');
    m.metric('เส้นสเปกตรัมตัวอย่าง',s.species==='nitrogen'?'N₂⁺ ประมาณ 427.8 nm':s.altitude>=195?'O ประมาณ 630.0 nm':'O ประมาณ 557.7 nm');
    m.metric('ความสูงที่เลือก',s.altitude+' กม.');return m;
  },
};
