import {
  range, solarShadow, views,
} from '../phenomena-science.mjs';

export default {timed:true,spinner:'offset',alignment:'zenith',controls:[range('offset','เลื่อนเวลา (วัน)',-1,1,0,.005),range('height','ความสูงของแท่ง (เมตร)',.2,2.5,1,.1),views],guide:[['อ่านตำแหน่งดวงอาทิตย์',{view:'space'}],['เทียบเงาใกล้เที่ยง',{view:'ground',offset:0}]],build:(s,state,A)=>solarShadow(A,s,state,false)};
