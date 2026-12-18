const cities=['吉隆坡','槟城','兰卡威'];
const areas=['吉隆坡 · 市中心','槟城 · 乔治市','兰卡威 · 海滨'];
const nights=[2,2,3],starts=[0,2,4],stayIndex=[0,0,1,1,2,2,2,-1];
const cityOf=d=>d<2?0:d<4?1:2;
// 只作当日参考，不生成活动、订单或费用。日期是建议游玩日，并非演出公告。
const festivalTips={
 0:{name:'捞生',when:'19:15–20:30 · 随晚餐',note:'在酒店附近的中餐厅问问有没有两人小份 Yee Sang。一起把彩丝高高拌起，互道吉祥话。若航班晚点或只卖大份，就照常就近吃饭。',
    url:'https://www.mandarinoriental.com/en/kuala-lumpur/petronas-towers/lunar-new-year',source:'吉隆坡文华东方新春资讯',check:'先问当日供应、份量和价格。'},
 1:{name:'高桩舞狮',when:'15:30–16:30 · 可替换部分午休',note:'去双子塔前，看看 Pavilion KL 有没有顺路的高桩场次。认准 High Pole 或 Acrobatic Lion Dance，能赶上就看一场狮子跃桩，时间不合就保留午休。',
    url:'https://www.pavilion-kl.com/',source:'Pavilion KL 官网',check:'当日场次与地点待确认。'},
 3:{name:'极乐寺亮灯',when:'17:30–20:30 · 替换海墘散步与晚餐',note:'17:30–18:30 去亚依淡，18:30–19:15 晚餐，若当晚亮灯则 19:15–20:00 赏灯，20:00–20:30 预留回程。先想好怎么回酒店，若下山晚或路上拥堵，就留在乔治市。',
    url:'https://mypenang.gov.my/events.php',source:'槟城旅游局活动日历',check:'亮灯日期及夜间开放时间待确认。'}
};
function festivalFor(plan,i){
 const date=dateAt(plan,i);
 return date>='2027-02-06'&&date<='2027-02-20'?festivalTips[i]:undefined;
}
const hotels=[
 [['吉隆坡盛贸饭店',850,'Traders Hotel · 住 KLCC 公园旁，傍晚步行看双子塔，预订时区分房间朝向。'],['Aloft Kuala Lumpur Sentral',600,'适合早班 ETS，住中央车站附近，减少拖行李换乘。'],['The Kuala Lumpur Journal',550,'武吉免登一带，找晚餐方便，偏好安静可要求高层房。']],
 [['The George Penang',750,'靠近乔治市老街，适合傍晚慢走，预订时可询问背街房。'],['JEN Penang Georgetown',580,'光大附近，方便打车去升旗山，周围餐饮选择多。'],['Eastern & Oriental Hotel',1350,'想在酒店看海可选这里，预留半天享受泳池和下午茶。']],
 [['Pelangi Beach Resort',1300,'珍南海滩，步行找餐厅方便，三晚不换酒店。确认早餐和客房离海距离。'],['Aloft Langkawi Pantai Tengah',800,'中央海滩一带，适合看重性价比、愿意步行去海边的两人。'],['The Danna Langkawi',1900,'靠近缆车一侧，适合安静度假。去珍南和红树林需另外安排车。']]
];
const legs=['吉隆坡市内与接机','吉隆坡至槟城','槟城市内','槟城至兰卡威','兰卡威岛内与送机'];
const spans=[[0,1],[2,2],[2,3],[4,4],[4,7]];
const modes=[
 [['机场快线＋轨道交通',290,'快线到 KL Sentral，换轻轨或短途叫车。白天出行较好估时。'],['Grab 接机与市内打车',420,'带箱子直达酒店，傍晚留出拥堵时间。'],['吉隆坡自驾',600,'计入停车和过路费，次日需还车，市中心不推荐。']],
 [['ETS＋北海渡轮',380,'早饭后到 KL Sentral，搭北上 ETS 到 Butterworth，按指示换步行渡轮进乔治市。大箱子多可改打车过桥。','08:00','15:45','train-front'],['长途巴士＋接驳',240,'按车票确认出发站和下车点。若到槟岛 Sungai Nibong，打车去酒店，节日堵车时取消傍晚散步。','08:00','16:30','bus'],['异地还车自驾',1150,'沿南北大道北上，留出午餐、休息、过桥与还车时间。先确认异地还车费。','09:00','16:00','car']],
 [['步行＋Grab',220,'老城主要步行，升旗山上下山车站往返用 Grab，避免找停车位。'],['Rapid Penang 公交',80,'乔治市步行，去升旗山可查 204 路。提早出门，给候车留余量。'],['槟城自驾',520,'更适合环岛，乔治市单行道和停车会占用时间。']],
 [['槟城直飞兰卡威',850,'从酒店去 PEN 机场，优先选中午直飞 LGK 的航班，确认托运行李额度，落地后到酒店。','10:15','15:30','plane'],['陆路接驳＋渡轮',620,'从槟城乘车到 Kuala Kedah 码头，换船到瓜镇 Kuah 再去酒店。确认船班再订接驳。','08:00','16:00','ship'],['包车到码头＋渡轮',1050,'司机接到 Kuala Perlis 码头，步行登船到瓜镇。费用含两人船票和两端接驳，按船班倒推发车时间。','08:30','15:30','car']],
 [['Grab＋预约接送',520,'缆车与海滩分段叫车，红树林提前约好往返，避免在偏远码头等车。'],['两天包车＋送机',1050,'两个整天都由司机接送，适合多停几处，确认等候时长及清晨送机费用。'],['兰卡威自驾',790,'行程自由，另核实取还车地点、押金、保险及停车安排。']]
];
const spots=[
 ['湖滨植物园','花园雨林',1,'早晨沿湖散步，选择有树荫的短环线。太阳升高就去吃午饭。',0,1,'09:30','11:30'],
 ['双子塔与 KLCC 公园','城市地标',1,'从湖边找双塔倒影，等到亮灯再回酒店。默认只看外观，不排队登塔。',0,1,'17:30','20:00'],
 ['乔治市老街与壁画','古城人文',2,'从亚美尼亚街一路看骑楼和壁画，走累了就在附近喝白咖啡。',0,2,'17:30','19:00'],
 ['升旗山与 The Habitat','花园雨林',3,'乘缆索铁路上山，慢走树冠步道。人多时缩短山顶停留，午后回城。预算含两人往返及步道。',450,3,'08:30','13:00'],
 ['姓周桥与海墘街','古城人文',2,'短走木栈道再去找炒粿条。这里有人居住，留意开放时间，避免拍摄屋内。',0,3,'17:00','18:15'],
 ['珍南海滩日落','海岛沙滩',4,'脱鞋沿沙滩慢慢走，傍晚就近吃晚餐。到得晚可移到后两天。',0,4,'18:00','19:45'],
 ['Kilim 红树林巡游','湿地生态',5,'从 Kilim 码头乘船看石灰岩与红树林，选择不喂食野生动物的船家。费用不含岛内用车。',580,6,'09:30','12:30'],
 ['兰卡威缆车与天空之桥','山海观景',6,'从东方村搭 SkyCab，上山后按能见度决定是否走 SkyBridge。遇停运就休息或换室内活动。',420,5,'09:30','13:00'],
 ['中央海滩散步','海岛沙滩',4,'Pantai Tengah 一带适合安静散步，可替换珍南日落。',0,5,'17:30','19:30'],
 ['独立广场与中央市场','古城人文',1,'在老城看建筑，再到中央市场逛手工艺品。可替换植物园。',0,1,'09:30','12:00'],
 ['槟城侨生博物馆','古城人文',2,'雨天改逛娘惹宅邸，提前核对春节开放和导览时间。',120,3,'10:00','11:30'],
 ['丹绒鲁海滩','海岛沙滩',5,'红树林结束后若天气好，可绕到北岸看离岸小岛，提前约好返程车。',0,6,'15:30','17:30'],
 ['兰卡威海底世界','室内备选',8,'天气不适合登高时，改在珍南附近看水族馆。',240,5,'10:00','12:00'],
 ['武吉免登与阿罗街','城市地标',1,'晚饭想尝小吃再去，节日先查营业情况。若刚下飞机，建议直接在酒店附近吃。',0,0,'19:00','20:30'],
 ['槟城植物园','花园雨林',3,'无需上山的轻松替代，沿林荫道散步，远观野生动物。',0,3,'09:30','11:30']
];
const kinds={'交通':'car','住宿':'bed-double','餐饮':'utensils','海岛沙滩':'waves','山海观景':'mountain-snow','城市地标':'camera','古城人文':'landmark','花园雨林':'trees','湿地生态':'binoculars','自由活动':'coffee','行前准备':'luggage','室内备选':'bookmark'};
const titles=['上海出发，抵达吉隆坡','湖滨绿意与双塔夜色','从吉隆坡到乔治市','升旗山雨林与老城海岸','抵达兰卡威，海边看日落','天空之桥与海岛慢时光','乘船穿行红树林','兰卡威启程，回到上海'];
const route=['上海 · 吉隆坡','植物园 · 双子塔','吉隆坡 · 槟城','升旗山 · 姓周桥','槟城 · 兰卡威','缆车 · 天空之桥','红树林 · 海滨','兰卡威 · 上海'];
function attraction(i,id='s'+i){
 const [name,type,pic,note,cost,day,start,end]=spots[i];
 return {id,name,type,pic,note,cost,day,start,end,spot:i};
}
function eventRow(id,day,start,end,name,type,note,cost=0,pic=-1){
 return {id,day,start,end,name,type,note,cost,pic};
}
function initial(){
 const e=eventRow,s=attraction;
 return addTimeDetails({schema:'west-my-1',islandVersion:1,date:'2027-02-07',times:{},limit:22000,titles:[...titles],short:[...route],
 hotels:hotels.map(group=>({name:group[0][0],cost:group[0][1]})),mode:modes.map(()=>0),fares:modes.map(g=>g[0][1]),checks:[],orders:{},extra:[{id:'food',name:'两人八天餐饮',cost:2400},{id:'other',name:'旅行保险、通信及其他',cost:600}],
 events:[
 e('airport',0,'07:30','10:30','抵达上海浦东国际机场','行前准备','按实际航班倒推抵达时间，办理托运、安检，慢慢吃早餐。'),
 e('go',0,'10:30','16:15','上海浦东飞往吉隆坡','交通','PVG 至 KUL，优先选择上午直飞。这是预留时段，购票后替换为实际时间。',3200,0),
 e('entry',0,'16:15','17:30','入境和提取行李','行前准备','备好 MDAC 确认信、返程行程单和首晚酒店地址。'),
 e('pickup',0,'17:30','19:00','前往酒店，办理入住','住宿','放好行李再下楼吃饭。',0,1),
 e('dinner',0,'19:15','20:30','酒店附近吃晚餐','餐饮','椰浆饭或肉骨茶二选一，第一晚不赶景点。'),
 s(0),e('nap',1,'12:00','16:30','午餐和午休','自由活动','最热的时段留在室内，午后再出门。'),s(1),
 s(2),e('penfood',2,'19:00','20:30','乔治市小吃晚餐','餐饮','从福建虾面、炒粿条和煎蕊里各挑一样，春节先看营业时间。'),
 s(3),e('penrest',3,'13:30','16:00','午餐后回酒店休息','自由活动','如果下山排队久，晚些再去海边。'),s(4),
 s(5),e('islandfood',4,'19:45','21:00','海边晚餐','餐饮','点海鲜先确认单价和重量。'),
 e('kilim',6,'08:30','09:30','前往 Kilim 码头','交通','按船家通知确认集合地点。'),s(6),
 e('pool',6,'14:30','18:30','下午留给酒店和泳池','自由活动','吃完午饭就回酒店。想多看一处海岸再考虑丹绒鲁。',0,8),
 s(7),e('free',5,'14:30','17:00','自由活动与天气备用','自由活动','喝杯咖啡，游泳或午睡。红树林与缆车可根据天气交换日期。',0,8),
 e('pack',6,'20:00','21:00','整理行李，确认返程','行前准备','核对航站楼、行李直挂和送机时间。'),
 e('drop',7,'06:30','08:00','退房，前往兰卡威机场','交通','根据出票时间调整出发时刻。早班出发可提前约车和打包早餐。'),
 e('back',7,'09:30','21:30','兰卡威经吉隆坡返回上海','交通','优先找当天抵沪、有转机保障的联程票。以下仅是目标时间，未确认能联出票。分开买可能需转航站楼、提行李和重新托运，缓冲不足就换更早的首程。',4300,7)
 ]});
}
function dateAt(p,i){
 const d=new Date(p.date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+i);
 return d.toISOString().slice(0,10);
}
const shift=(time,n)=>{const [h,m]=time.split(':').map(Number),v=h*60+m+n;return String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0')};
function eventsFor(p,i){
 const rows=p.events.filter(e=>e.day===i);
 if(i===2||i===4){
  const leg=i-1,option=modes[leg][p.mode[leg]],[name,,note,,,ic]=option,[start,end]=p.times[leg]||option.slice(3,5);
  const meal=rows.findIndex(e=>e.id==='penout'&&e.start==='08:30'&&e.end==='09:45');
  if(meal>=0&&start<'10:00'&&start>='01:30')rows[meal]={...rows[meal],start:shift(start,-90),end:shift(start,-15),note:'按跨城交通时间提前退房，酒店早餐未开可提前打包。'};
  rows.push({...eventRow('ride',i,start,end,name,'交通',note),leg,ic},
  {...eventRow('stay',i,end,shift(end,50),'入住'+cities[cityOf(i)]+'酒店','住宿','行李放好后休息一下，再看是否出门。',0,i),booking:cityOf(i)});
 }
 return rows.sort((a,b)=>a.start.localeCompare(b.start));
}
function items(p){
 return [
 ...p.events.filter(e=>e.cost||['go','back'].includes(e.id)||p.orders[e.id]).map(e=>({...e,when:dateAt(p,e.day)+' '+e.start+'–'+e.end,group:e.type})),
 ...p.hotels.map((h,i)=>({...h,id:'h'+i,day:starts[i],cost:Math.round(h.cost*nights[i]*100)/100,group:'住宿',when:dateAt(p,starts[i])+' 至 '+dateAt(p,starts[i]+nights[i])})),
 ...p.mode.map((m,i)=>({id:'m'+i,name:legs[i]+' · '+modes[i][m][0],cost:p.fares[i],day:spans[i][0],group:'交通',when:dateAt(p,spans[i][0])+(i%2?' '+(p.times[i]||modes[i][m].slice(3,5)).join('–'):' 至 '+dateAt(p,spans[i][1]))})),
 ...p.extra.map(a=>({...a,group:'其他',when:dateAt(p,0)+' 至 '+dateAt(p,7)}))
 ];
}
const total=p=>items(p).reduce((sum,a)=>sum+Math.round(a.cost*100),0)/100;
const stamp=a=>JSON.stringify([a.name,a.when,a.cost]);
const stale=(p,a)=>p.orders[a.id]&&p.orders[a.id].stamp!==stamp(a);
