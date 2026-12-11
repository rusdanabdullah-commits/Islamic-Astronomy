import {range, solarShadow} from '../phenomena-science.mjs';

export default {
  timed:true,quick:true,diagramOnly:true,defaultView:'ground',spinner:'minutes',alignment:'zenith',
  controls:[range('minutes','เลื่อนจากเวลาอ้างอิง (นาที)',-180,180,0,1),range('height','ความสูงของแท่ง (เมตร)',.2,2.5,1,.1)],
  guide:[
    ['ก่อนเวลาอ้างอิง 90 นาที',{minutes:-90}],
    ['ที่เวลาอ้างอิง',{minutes:0}],
    ['หลังเวลาอ้างอิง 90 นาที',{minutes:90}],
  ],
  build:(s,state,A)=>solarShadow(A,s,state,false),
};
