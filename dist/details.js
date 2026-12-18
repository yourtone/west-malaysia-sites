// 既有活动沿用原 ID。更新只改旧默认时间，不覆盖自行修改的活动。
const timings={
 airport:['07:30','10:30','06:20','09:20'],go:['10:30','16:15','09:20','14:55'],
 entry:['16:15','17:30','14:55','16:25'],pickup:['17:30','19:00','16:25','18:30'],
 penfood:['19:00','20:30','19:30','20:30'],islandfood:['19:45','21:00','20:00','21:00'],
 drop:['06:30','08:00','07:00','08:00'],back:['09:30','21:30','10:00','21:30']
};
const addRows=[
 ['gardenride',1,'08:00','09:30','早餐，前往湖滨植物园','交通','08:00–08:45 早餐，08:45–09:30 乘车、找入口，含 15 分钟余量。'],
 ['klmeal',1,'20:00','21:00','KLCC 附近晚餐','餐饮','就近吃饭，若想早睡可提前离开公园。'],
 ['klout',2,'07:00','07:45','早餐和退房','住宿','带上轻食，留出时间核对证件与电子车票。'],
 ['hillride',3,'07:00','08:30','早餐，前往升旗山下站','交通','07:00–07:45 早餐，07:45–08:30 乘车，预留堵车时间。'],
 ['bridgefood',3,'18:45','20:00','乔治市晚餐','餐饮','留在老城尝炒粿条。若选灯会，改在亚依淡用餐。'],
 ['penout',4,'08:30','09:45','早餐和退房','住宿','08:30–09:15 早餐，09:15–09:45 整理行李、退房。若搭早班船，提前办理。'],
 ['boatmeal',6,'07:30','08:15','早餐与出海准备','行前准备','核对集合点，带水和防晒衣。'],
 ['boatback',6,'12:30','14:30','码头午餐，返回酒店','交通','12:30–13:30 简餐，13:30–14:30 回酒店，留 15 分钟候车。'],
 ['boatdinner',6,'18:45','19:45','度假区晚餐','餐饮','就在住处附近吃饭，不再横穿海岛。'],
 ['cableout',5,'08:00','09:30','早餐，前往东方村','交通','08:00–08:45 早餐，08:45–09:30 到缆车站，开放时间变化时顺延。'],
 ['cableback',5,'13:00','14:30','东方村午餐，回酒店','交通','13:00–13:50 午餐，13:50–14:30 回酒店。'],
 ['s8',5,'17:15','18:15','中央海滩散步','海岛沙滩','看体力决定，累了可多睡一会儿。',0,4],
 ['lastmeal',5,'18:45','19:45','海边晚餐','餐饮','18:15 后留半小时去餐厅，饭后回酒店。'],
 ['early',7,'06:30','07:00','退房，取打包早餐','住宿','前一晚结清杂费，核对送机车辆。'],
 ['home',7,'21:30','22:45','浦东入境和取行李','行前准备','留足入境和行李转盘等候时间，之后按实际住址安排回家。']
];
const stages={
 airport:'06:20 抵达浦东并托运|07:20 安检与出境|08:20 到登机口，留出候机时间|09:20',
 go:'09:20 浦东飞吉隆坡 · 参考 FM885|14:55',
 pickup:'16:25 快线或叫车进城，含换乘|18:00 办理入住|18:30',
 nap:'12:00 午餐|13:00 回酒店午休|16:30',
 s1:'17:30 KLCC 公园散步|18:30 湖边休息，等双塔亮灯|20:00',
 rail:'08:00 前往 KL Sentral|08:45 找站台、候车|09:35 ETS EP9124 至北海|13:40 步行至码头、等船|14:30 渡轮过海与上岸预留|15:00 前往酒店|15:45',
 air:'10:15 前往槟城机场|11:15 托运、安检、简餐及候机|13:30 飞兰卡威 · 参考 AK6242|14:05 提取行李|14:50 叫车去酒店|15:30',
 s3:'08:30 排队、缆索铁路上山|09:30 The Habitat 雨林步道|11:30 观景、休息|12:00 排队下山|13:00',
 penrest:'13:30 午餐|14:30 回酒店休息|16:00',
 s6:'09:30 集合、听船家讲解|10:00 红树林与石灰岩水道|12:00 返航及上岸缓冲|12:30',
 s7:'09:30 购票及等候，核对开放时间|10:15 乘缆车上山、观景|11:15 天空之桥慢走|12:00 排队下山，含天气缓冲|13:00',
 back:'10:00 兰卡威飞吉隆坡 · 目标时段|11:15 转机、午餐、出境及候机|16:00 吉隆坡飞上海 · 参考 FM886|21:30'
};
function stageRows(plan,e){
 const code=e.leg===1?'rail':e.leg===3?'air':e.id;
 if(!Object.hasOwn(stages,code)||e.leg!==undefined&&plan.mode[e.leg]!==0)return [];
 const a=stages[code].split('|');
 if(a[0].slice(0,5)!==e.start||a.at(-1)!==e.end)return [];
 return a.slice(0,-1).map((s,i)=>[s.slice(0,5),a[i+1].slice(0,5),s.slice(6)]);
}
function swapIslandDays(plan){
 for(const e of plan.events)if([5,6].includes(e.day)&&e.id!=='pack')e.day=11-e.day;
}
function detailed(plan){
 addTimeDetails(plan);
 if(plan.islandVersion)return plan;
 // 旧版的标题、简称和活动分开存储。只迁移沿用旧默认时间的两天，手动互换过的不再互换。
 const base=initial();
 for(const d of [5,6]){
  if(plan.short[d]===route[11-d])plan.short[d]=route[d];
  if(plan.titles[d]===titles[11-d])plan.titles[d]=titles[d];
 }
 const island=p=>p.events.filter(e=>[5,6].includes(e.day)&&e.id!=='pack');
 const saved=island(plan), expected=island(base);
 const dinner=saved.find(e=>e.id==='boatdinner');
 const oldDinner=dinner?.start==='19:00'&&dinner.end==='20:15';
 const unchanged=reverse=>saved.length===expected.length&&expected.every(e=>saved.some(a=>
  a.id===e.id&&a.day===(reverse?11-e.day:e.day)&&a.name===e.name&&!plan.orders[a.id]
  &&((a===dinner&&oldDinner)||(a.start===e.start&&a.end===e.end))));
 if(unchanged(true))swapIslandDays(plan);
 if(oldDinner&&unchanged(false)){
  dinner.start='18:45';dinner.end='19:45';
 }
 plan.islandVersion=1;
 return plan;
}
function addTimeDetails(plan){
 if(plan.detailVersion)return plan;
 for(const e of plan.events){
  if(e.id==='drop'&&e.name==='退房，前往兰卡威机场')e.name='前往兰卡威机场';
  if(!Object.hasOwn(timings,e.id))continue;
  const [start,end,a,b]=timings[e.id];
  if(e.start===start&&e.end===end){e.start=a;e.end=b}
 }
 for(const args of addRows){
  const row=eventRow(...args);
  if(row.id==='s8'){if(plan.events.some(e=>e.spot===8))continue;row.spot=8}
  if([5,6].includes(row.day)){
   const anchor=plan.events.find(e=>e.id===(row.day===5?'free':'kilim'));
   if(anchor&&[5,6].includes(anchor.day))row.day=anchor.day;
  }
  if(!plan.events.some(e=>e.id===row.id)&&!eventsFor(plan,row.day).some(e=>row.start<e.end&&row.end>e.start))plan.events.push(row);
 }
 plan.detailVersion=1;
 return plan;
}
const areasGuide=['KLCC 公园旁看夜景，想少拖行李就住 KL Sentral 车站旁。','乔治市老城边缘，选背街房。光大附近叫车也方便。','珍南海滩吃饭方便，中央海滩相对安静。连住三晚。'];
const hotelRefs=[['traders-kuala-lumpur','aloft-kuala-lumpur-sentral'],['the-george-george-town-penang','jen-penang'],['meritus-pelangi-beach-resort-and-spa-langkawi','aloft-langkawi-pantai-tengah']];
const jobs=[
 ['outbound',0,'确认浦东至吉隆坡直飞、行李和晚到留房'],
 ['klroom',0,'预订吉隆坡两晚，记录取消期限'],
 ['festival',1,'按兴趣查捞生小份、舞狮场次和极乐寺夜间开放'],
 ['ets',2,'订吉隆坡至北海车票，核对北海渡轮和备用叫车'],
 ['penroom',2,'预订乔治市两晚，确认接送点及寄存'],
 ['hill',3,'核对升旗山缆索铁路与 The Habitat 开放安排'],
 ['island',4,'订槟城至兰卡威交通，确认托运或码头接驳'],
 ['lgkroom',4,'预订兰卡威三晚，核对早餐与送机'],
 ['cable',5,'核对缆车维护日及天空之桥开放情况'],
 ['boat',6,'确认 Kilim 集合点、回程接车和天气退改'],
 ['flight',7,'优先锁定当天抵沪的全程票，核对转机保护及行李'],
 ['taxi',7,'预约送机，按出票时间调整早餐和退房']
];
const prepJobs=['两本护照有效期及免签天数已核对','保存英文往返机票与住宿确认单','核对乘船活动保障、保险和紧急联系人','备好支付卡、现金和通信方案','旅客一已提交 MDAC，保存确认信','旅客二已提交 MDAC，保存确认信','准备防水袋、泳衣、防蚊用品、雨衣和山间外套','确认返程联程、托运行李和转机航站楼'];
