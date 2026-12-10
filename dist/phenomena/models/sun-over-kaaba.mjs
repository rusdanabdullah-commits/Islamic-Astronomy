import {
  range, solarShadow, views,
} from '../phenomena-science.mjs';

export default {timed:true,spinner:'offset',alignment:'kaaba',controls:[range('offset','เลื่อนเวลา (วัน)',-.35,.35,0,.0025),range('height','ความสูงของแท่ง (เมตร)',.2,2.5,1,.1),views],guide:[['ตรวจจุดใต้ดวงอาทิตย์',{view:'space',offset:0}],['ลากแนวจากปลายเงากลับโคน',{view:'ground',offset:0}]],build:(s,state,A)=>solarShadow(A,s,state,true)};
