'use strict';
const $=q=>document.querySelector(q), dialog=$('dialog'), key='west-my-planner-v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const icon=(n,size=18)=>n?'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><'+icons[n]+'</svg>':'';
const btn=(act,label,ic='',cls='plain')=>`<button type="button" class="${cls}" data-action="${act}" aria-label="${esc(label)}">${icon(ic)}<span>${esc(label)}</span></button>`;
const img=(n,label)=>`<button type="button" class="thumbnail" data-action="photo" aria-haspopup="dialog" aria-label="查看大图 · ${esc(label)}"><img src="assets/${n}.webp" alt="${esc(label)}"></button>`;
const viewer=$('#viewer');
function previewPhoto(thumb){
 const target=viewer.querySelector('img');
 target.src=thumb.src;
 target.alt=thumb.alt;
 $('#photoTitle').textContent=thumb.alt+' · AI 示意图';
 viewer.showModal();
}
viewer.addEventListener('click',e=>{
 if(e.target===viewer||e.target.closest('button'))viewer.close();
});
const money=v=>'¥'+v.toLocaleString('zh-CN',{maximumFractionDigits:2});
let p=initial(),historyList=[],page=0,day=0,filter='全部',cityFilter=-1,memoryOnly=false,toastTimer;
try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&validPlan(saved.p)){p=detailed(saved.p);historyList=saved.historyList||[]}}catch{memoryOnly=true}
function toast(s){if(dialog.open){dialog.querySelector('[role=status]').textContent=s;return}$('#toast').textContent=s;$('#toast').className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',3000)}
function change(label,fn){
 const old=structuredClone(p);fn();
 historyList.unshift({time:new Date().toLocaleString('zh-CN',{hour12:false}),label,data:old});
 historyList.length=Math.min(25,historyList.length);
 try{localStorage.setItem(key,JSON.stringify({p,historyList}));memoryOnly=false}catch{memoryOnly=true}
 queueProgress();dialog.close();render();toast(memoryOnly?'无法写入浏览器，请导出备份':label+' · 已保存');
}
const md=i=>dateAt(p,i).slice(5).replace('-','/');
const cn=i=>md(i).split('/').map(Number).join('月')+'日';
const week=i=>'周'+'日一二三四五六'[new Date(dateAt(p,i)).getUTCDay()];
const dayNo=i=>'DAY 0'+(i+1);
const tag=(s,c='')=>`<span class="tag ${c}">${esc(s)}</span>`;
const link=(url,label)=>`<a href="${url}" target="_blank" rel="noreferrer">${label}</a>`;
const pages=['每日行程','景点探索','住宿交通','入境准备','预算预订'];
const symbols=['map','compass','bed-double','file-check-2','wallet'];
const travel=i=>modes[i][p.mode[i]][0];
const summary=i=>{
 const special=rows=>rows.filter(e=>e.spot!==undefined||e.id.startsWith('u')||/^s[0-9]+$/.test(e.id)||['go','back'].includes(e.id));
 const list=special(eventsFor(p,i)), original=special(eventsFor(baseline,i));
 const diff=list.map(e=>e.name).join()!==original.map(e=>e.name).join();
 const first=list[0];
 const text=list.slice(0,2).map(e=>e.name).join(' · ')||'自由安排';
 return {name:diff&&p.short[i]===route[i]?text:p.short[i],title:diff&&p.titles[i]===titles[i]?text:p.titles[i],pic:(diff||i===5||i===6)&&first?.pic>=0?first.pic:i};
};
const baseline=initial();
const stay=i=>p.hotels[stayIndex[i]]?.name;
const subhead=(name,action='')=>`<div class="flex"><h2>${name}</h2>${action}</div>`;
const header=(name,desc,action='')=>`<div class="sectionhead">${subhead(name,action)}<p>${desc}</p></div>`;
const overview=()=>items(p).filter(a=>stale(p,a)).length;
function render(){
 $('nav').innerHTML=pages.map((s,i)=>btn('nav:'+i,s,symbols[i],page===i?'active':'')).join('');
 $('.tools').innerHTML=btn('history','版本记录','history','history')+btn('settings','编辑行程','pencil-line','primary');
 $('#banner').innerHTML=`<div class="kicker"><span>🇲🇾</span> WEST MALAYSIA</div>
 <h1>马来西亚 · 西马之旅</h1>
 <div class="stats">${icon('calendar-days')}${dateAt(p,0).slice(0,4)}年${cn(0)} – ${dateAt(p,7).slice(0,4)!==p.date.slice(0,4)?dateAt(p,7).slice(0,4)+'年':''}${cn(7)}<i></i>${icon('users-round')}2 人<i></i>8 天 7 晚</div>
 <div class="journey">上海 ${icon('plane',17)} 吉隆坡 <b></b> 槟城 <b></b> 兰卡威 ${icon('plane',17)} 上海</div>`;
 const staleCount=overview();
 $('#alert').innerHTML=(memoryOnly?'<p class="notice">当前仅临时保存，请在版本记录中导出备份。</p>':'')+(staleCount?btn('nav:4',staleCount+' 项预订与新计划有差异，请核对原订单','triangle-alert','notice'):'');
 $('main').innerHTML=[daily,explore,lodging,prep,budget,progressPage][page]();
 $('footer').innerHTML=`<span>${icon('save',15)} ${memoryOnly?'暂未持久保存':'保存在此浏览器'} · 风景图为 AI 示意</span><div>${btn('export','导出行程','download')}${btn('import','导入备份','upload')}</div>`;
}
function festivalNote(i,compact=false){
 const tip=festivalFor(p,i);
 if(!tip)return '';
 if(compact)return `<small class="festLabel">春节可选 · ${tip.name}</small>`;
 return `<section class="festival" aria-label="春节可选推荐">
 <div><span class="festLabel">春节可选</span><strong>${tip.name}</strong><small>${tip.when}</small></div>
 <p>${tip.note}</p><small>${tip.check} ${link(tip.url,tip.source)}</small>${choiceButtons("fest-"+i)}</section>`;
}
function daily(){
 const rows=eventsFor(p,day),local=cityOf(day)*2;
 const overlap=rows.some((e,i)=>rows.slice(0,i).some(a=>a.end>e.start));
 const transfer=day===2||day===4;
 const ride=transfer?travel(day-1):travel(local);
 const warnings=[];
 if(day===7&&rows.some(e=>e.id==='back'))warnings.push('先确认能在当天抵沪。首程和后段只作选票参考，尚未确认能联出票。');
 for(const e of rows){
   if(e.spot!==undefined&&cityOf(spots[e.spot][5])!==cityOf(day))warnings.push(esc(e.name)+' 位于'+cities[cityOf(spots[e.spot][5])]+'，与当天城市不符，请调整日期。');
 }
 if(day===7&&rows.some(a=>a.spot!==undefined))warnings.push('今天需要转机回上海，建议把景点移到前一天。');
 if(day===7&&p.hotels[2].name===hotels[2][2][0])warnings.push('西北岸出发，和酒店核对清晨送机时间。');
 const links=[
  '', '',link('https://www.ktmb.com.my/train-timetable/','ETS 时刻表')+' · '+link('https://penangport.gov.my/en/services/service/ferry-services','北海渡轮'),
  link('https://www.penanghill.gov.my/','升旗山开放信息'),link('https://www.airasia.com/flights/en/gb/from-penang-pen-to-langkawi-lgk/','槟城至兰卡威航线')+' · '+link('https://www.langkawiferryline.com/','大陆码头船班'),
  '', '', ''];
 if(day===0)links[day]=link('https://zbordirect.com/en/tools/schedule/PVG/KUL','去程班表');
 if(day===7)links[day]=link('https://zbordirect.com/en/tools/schedule/LGK/KUL','兰卡威至吉隆坡')+' · '+link('https://zbordirect.com/en/tools/schedule/KUL/PVG','吉隆坡至浦东');
 if(rows.some(e=>e.spot===6))links[day]+=link('https://kilimgeoforestpark.com/kilim-mangrove-tour/','Kilim 码头船游');
 if(rows.some(e=>e.spot===7))links[day]+=link('https://panoramalangkawi.com/operation-calendar/month/'+dateAt(p,day).slice(0,7)+'/','SkyCab 营运日历');
 return `<div class="layout"><aside class="paper"><div class="flex"><h2>行程总览</h2>${btn('all','查看全部','list','sub')}</div>
 <div class="daylist">${p.short.map((s,i)=>`<div class="day ${day===i?'chosen':''}" data-action="day:${i}" >${img(summary(i).pic,summary(i).name)}<button class="dayText" aria-pressed="${day===i}"><small><strong>DAY ${i+1}</strong> ${md(i)} ${week(i)}</small><b>${esc(summary(i).name)}</b></button>${icon('chevron-right',17)}</div>`).join('')}</div></aside>
 <article class="paper">
 <div class="flex"><div class="eyebrow">${dayNo(day)}<i></i>${cn(day)} ${week(day)}</div>${btn('rename','编辑当天','pencil','sub')}</div>
 <div class="heading"><h2>${esc(summary(day).title)}</h2><span class="pace">${icon('leaf',15)}${overlap?'偏紧':rows.filter(a=>a.spot!==undefined).length>2?'适中':'轻松'}</span></div>
 <div class="details">${btn('nav:2',ride,transfer?modes[day-1][p.mode[day-1]][5]:'car')}${btn('nav:2',stay(day)||'退房 · '+stay(6),'bed-double')}${[5,6].includes(day)?btn('swap','互换海岛两日','rotate-ccw','sub'):''}</div>
 ${warnings.map(w=>'<div class="notice">'+w+'</div>').join('')}
 ${overlap?'<div class="notice">活动时段重叠，请调整时间或删减一项。</div>':''}
 <div class="dayActions">${progressLink()}<small data-sync>${esc(syncStatus)}</small></div>
 <small>时间均为当地时间，交通以出票为准。标记兴趣可供下次调整，暂不删减行程。</small>
 ${festivalNote(day)}
 <div class="timeline">${rows.map((e,index)=>{
 const transport=['pickup','drop','kilim','boatback','cableout','cableback'].includes(e.id)?travel(local):'';
 const hotel=['pickup','nap','penrest','pool','drop','stay'].includes(e.id)?stay(day===7?6:day):'';
 const ic=e.ic||(['go','back'].includes(e.id)?'plane':transport?'car':kinds[e.type]);
 const act=e.leg!==undefined?'transfer:'+e.leg:e.booking!==undefined?'hotel:'+e.booking:'event:'+e.id;
 return `<div class="event" data-action="${act}"><time>${e.start}<small>${e.end}</small></time><span class="node ${ic}">${icon(ic,20)}</span><div class="body"><h3><button class="eventText">${esc(e.name)}</button></h3><p>${esc([transport,hotel,e.note].filter(Boolean).join(' · '))}</p>${timeDetails(e)}${e.spot!==undefined?choiceButtons('spot-'+e.spot):['餐饮','海岛沙滩','自由活动'].includes(e.type)?choiceButtons('event-'+e.id):''}</div>${e.pic>=0?img(e.pic,e.name):''}<span class="edit">${icon('pencil',16)}</span></div>${gapAfter(e,rows[index+1])}`
 }).join('')}</div>
 ${btn('add','添加活动','plus','dashed')}
 ${day===7?'':areaCard(cityOf(day))}
 <div class="dayTasks"><div class="flex"><b>当天相关待办</b>${btn('nav:5','全部待办','','sub')}</div>${taskList(jobs.filter(([id,d])=>taskDay(id,d)===day))}</div>
 ${links[day]?'<div class="hint">出发前核对 · '+links[day]+'</div>':''}
 <div class="flex bottom"><span>当天小计（含当晚房费及跨城票价）</span><b>${money(rows.reduce((a,e)=>a+e.cost,0)+(p.hotels[stayIndex[day]]?.cost||0)+(transfer?p.fares[day-1]:0))}</b></div>
 <small>三地市内交通、餐饮及杂费另计。时段为规划预留，车船与航班均待确认。</small>
 </article></div>`;
}
function explore(){
 return header('景点探索','先选城市，再按兴趣筛选。建议每天只安排一个主要景点。',btn('add','自定义活动','plus','outline'))+
 '<div class="filters cities">'+['全部城市',...cities].map((c,i)=>btn('city:'+(i-1),c,'',i-1===cityFilter?'picked':'')).join('')+'</div>'+
 '<div class="filters">'+['全部',...new Set(spots.map(s=>s[1]))].map(s=>btn('filter:'+s,s,'',s===filter?'picked':'')).join('')+'</div><div class="cards">'+
 spots.map(([name,type,pic,note,cost],i)=>{
 const chosen=p.events.filter(e=>e.spot===i);
 const place=cityOf(spots[i][5]);
 if(cityFilter!==-1&&place!==cityFilter)return '';
 return filter!=='全部'&&filter!==type?'':`<section class="paper card">${img(pic,name)}<div>${tag(cities[place]+" · "+type)}<h3>${name}</h3><p>${note}</p>${choiceButtons('spot-'+i)}<div class="flex"><small>${chosen.length?chosen.map(e=>'D'+(e.day+1)).join('、')+' 已安排':money(cost)+' / 两人'}</small>${btn('spot:'+i,chosen.length?'调整安排':'加入行程',chosen.length?'pencil':'plus','sub')}</div></div></section>`
 }).join('')+'</div><p class="hint">兰卡威的红树林与天空之桥各留半天，另一半留给休息。没有符合筛选的景点时，可切回全部分类。</p>';
}
function lodging(){
 return header('住宿推荐','每段选择一家酒店，两人住一间。房价为规划估算，可按实际订单修改。')+
 '<div class="cards">'+hotels.map((g,i)=>`<section class="card paper">${img([1,2,8][i],areas[i])}<div><div class="flex"><h3>${areas[i]}</h3>${tag(nights[i]+' 晚')}</div>
 <p>${md(starts[i])} 入住 · ${md(starts[i]+nights[i])} 退房</p><h3>${esc(p.hotels[i].name)}</h3><p>${g.find(h=>h[0]===p.hotels[i].name)?.[2]||'自选住宿，确认位置与接送安排。'}</p>
 <div class="flex"><b>${money(p.hotels[i].cost)} / 晚</b>${btn('hotel:'+i,'更换住宿','bed-double','sub')}</div></div></section>`).join('')+'</div>'+
 header('交通方式对比','按五段分别比较，两人合计，跨城段含两端接驳。切换方式会同步调整当天时间线与费用。')+
 `<div class="notice">中国驾照不能直接在马来西亚使用。按使馆提醒，自驾需持当地驾照并购买保险。 ${link('https://my.china-embassy.gov.cn/chn/fwzc/lsyw/lsbh/lstx/202607/t20260723_11990204.htm','中国驻马使馆提醒')}</div>`+
 modes.map((group,i)=>`<section class="paper block"><h3>${legs[i]+' · '+md(spans[i][0])+(i%2?'':' – '+md(spans[i][1]))}</h3>${group.map(([name,cost,note],j)=>`<div class="line"><div><b>${name} ${p.mode[i]===j?tag('已选'):''}</b><p>${note}</p></div>${btn('fare:'+i+':'+j,money(p.mode[i]===j?p.fares[i]:cost)+(p.mode[i]===j?' · 修改':' · 选用'),'','outline')}</div>`).join('')}</section>`).join('');
}
function prep(){
 const checklist=prepJobs;
 return header('签证与入境准备','按两人持中国普通护照、短期旅游规划。出行前请再次核对官方要求。')+
 `<div class="cols"><section class="paper block"><h3>免签条件</h3><p>护照有效期不少于 6 个月，单次停留不超过 30 日，每 180 日累计不超过 90 日，符合条件可免签旅游入境。</p>${link('https://my.china-embassy.gov.cn/chn/fwzc/lsyw/lszj/fhqz2024/cjwdvisa/202508/t20250801_11681383.htm','中马互免签证协定问答')}
 <h3>电子入境卡 MDAC</h3><p>按 ${cn(0)} 抵达，建议 ${dateAt(p,-2)} 填写。抵马前 3 天内两人分别在线提交，保存确认信，随身备查。</p>${link('https://imigresen-online.imi.gov.my/mdac/main','马来西亚移民局填写入口')} · ${link('https://my.china-embassy.gov.cn/chn/fwzc/lsyw/lsbh/lstx/202607/t20260723_11990204.htm','填报提醒')}
 <h3>吉隆坡入境与返程</h3><p>随身保留英文机票、三段酒店确认单和足够的旅行资金证明。首晚住 ${esc(p.hotels[0].name)}，填写时使用酒店订单上的完整地址。返程选择 ${cn(7)} 当天抵沪的联程票，确认行李能否直挂。</p></section>
 <section class="paper block">${subhead('双人清单',tag(p.checks.length+' / '+checklist.length))}<progress max="8" value="${p.checks.length}"></progress>${checklist.map((s,i)=>`<label class="line check"><input type="checkbox" data-check="${i}" ${p.checks.includes(i)?'checked':''}>${s}</label>`).join('')}</section></div>`;
}
function budget(){
 const list=items(p).sort((a,b)=>a.when.localeCompare(b.when)),sum=total(p),paid=list.reduce((t,a)=>t+(p.orders[a.id]?.paid||0),0);
 return header('预算与预订','金额均为两人合计，单位为人民币。待订项目使用估算价，录入订单时可修改。',btn('extra','新增费用','plus','outline'))+
 '<section class="paper totals">'+[['预计总额',sum],['人均费用',sum/2],['已支付',paid],[sum>p.limit?'超出预算':'剩余预算',Math.abs(p.limit-sum)]].map(([s,n])=>`<div><small>${s}</small><h2>${money(n)}</h2></div>`).join('')+'</section>'+
 `<section class="paper block">${subhead('费用明细',btn('settings','预算上限 '+money(p.limit),'pencil','sub'))}
 ${list.map(a=>`<div class="line cost"><div>${tag(a.group)} <b>${esc(a.name)}</b><p>${a.when}${p.orders[a.id]?.ref?' · '+esc(p.orders[a.id].ref):''}</p></div><b>${money(a.cost)}</b>${btn('order:'+a.id,stale(p,a)?'待复核':p.orders[a.id]?.status||'待记录','pencil',stale(p,a)?'warn outline':'outline')}</div>`).join('')}</section>`;
}
function modal(title,body,save,ok='保存修改',left=''){
 dialog.innerHTML=`<form><div class="flex"><h2 id="dialogtitle">${esc(title)}</h2>${btn('close','关闭','x','square')}</div>${body}
 ${save?`<div class="actions">${left}${btn('close','取消','','outline')}<button class="primary" type="submit">${ok}</button></div>`:''}<p role="status" class="warn"></p></form>`;
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();if(save) save(Object.fromEntries(new FormData(e.target)))};
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
const field=(label,name,val='',type='text',required=true)=>`<label>${label}<input name="${name}" type="${type}" value="${esc(val)}" ${required?'required':''} ${type==='number'?'min="0" max="9999999" step=".01"':type==='date'?'min="2000-01-04" max="2099-12-24"':'maxlength="180"'}></label>`;
const select=(label,name,options,sel)=>`<label>${label}<select name="${name}">${options.map((o,i)=>`<option value="${i}" ${sel===i?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
const pair=(a,b)=>'<div class="pair">'+a+b+'</div>';
const uid=()=> 'u'+Date.now();
function editEvent(e){
 const existing=p.events.find(a=>a.id===e.id),types=Object.keys(kinds);
 modal(existing?'调整活动':'添加活动',field('活动名称','name',e.name)+pair(select('安排日期','day',p.titles.map((s,i)=>'D'+(i+1)+' · '+md(i)),e.day),select('分类','type',types,types.indexOf(e.type)))+
 pair(field('开始','start',e.start,'time'),field('结束','end',e.end,'time'))+
 field('两人费用（元，已统一预算的项目填 0）','cost',e.cost,'number')+
 `<label>备注<textarea name="note" maxlength="500">${esc(e.note)}</textarea></label><p id="conflict"></p>`,v=>{
 if(v.start>=v.end||!v.name.trim())return toast('请填写名称，结束时间需晚于开始时间');
 const next={...e,...v,day:+v.day,type:types[v.type],cost:+v.cost};
 if(existing&&existing.name!==v.name){next.pic=-1;delete next.spot}
 change(existing?'更新活动':'添加活动',()=>{if(existing)Object.assign(existing,next);else p.events.push(next);day=next.day;page=0});
 },'保存安排',existing?btn('delete:'+e.id,'删除','trash-2','danger'):'');
 const form=dialog.querySelector('form');
 form.oninput=()=>{
 const v=Object.fromEntries(new FormData(form));
 const other=eventsFor(p,+v.day).filter(a=>a.id!==e.id&&a.end>v.start&&a.start<v.end);
 $('#conflict').textContent=other.length?'与 '+other.map(a=>a.name).join('、')+' 重叠，建议改时间。':'';
 };form.oninput();
}
function hotelForm(i){
 const g=hotels[i],h=p.hotels[i],selected=g.findIndex(a=>a[0]===h.name);
 modal(areas[i]+' · '+nights[i]+' 晚',select('推荐酒店','pick',[...g.map(a=>a[0]+' · '+money(a[1])), '自选酒店'],selected<0?g.length:selected)+
 '<p id="hotelDesc"></p>'+field('酒店名称或住宿地点','name',h.name)+field('每晚房价（元）','cost',Number(h.cost.toFixed(2)),'number'),v=>change('调整住宿',()=>{p.hotels[i]={name:v.name,cost:+v.cost}}));
 const f=dialog.querySelector('form').elements;
 $('#hotelDesc').textContent=g[selected]?.[2]||'';
 f.pick.onchange=()=>{const a=g[f.pick.value];f.name.value=a?.[0]||'';f.cost.value=a?.[1]||0;$('#hotelDesc').textContent=a?.[2]||''};
}
function orderForm(id){
 const a=items(p).find(a=>a.id===id),o=p.orders[id]||{},states=['待预订','已预订','已付款','无需预订'];
 const extra=p.extra.find(x=>x.id===id);
 modal('记录费用与预订',`<p>${esc(a.name)} · ${a.when}</p>`+(stale(p,a)?'<p class="notice">原安排为 '+esc(JSON.parse(o.stamp).join(' · '))+' 元。请自行联系商家确认，保存后标为已核对。</p>':'')+
 (extra?field('费用名称','name',a.name):'')+select('状态','status',states,states.indexOf(o.status))+
 pair(field('合计（元）','cost',a.cost,'number'),field('已付金额（元）','paid',o.paid||0,'number'))+
 field('订单号或平台','ref',o.ref,'text',false)+field('取消期限、联系人或备注','note',o.note,'text',false)+'<p>仅在本机记录。请勿填写证件号码或支付信息。</p>',v=>{
 const cost=+v.cost,paid=+v.status===2?cost:+v.paid;
 if(paid>cost)return toast('已付金额不能高于合计');
 change('更新预订记录',()=>{
 if(extra)Object.assign(extra,{name:v.name,cost});
 else if(/^h\d$/.test(id))p.hotels[id[1]].cost=cost/nights[id[1]];
 else if(/^m\d$/.test(id))p.fares[id[1]]=cost;
 else p.events.find(e=>e.id===id).cost=cost;
 p.orders[id]={status:states[v.status],ref:v.ref,note:v.note,paid,stamp:stamp({...a,name:v.name||a.name,cost})};
 });
 },'保存记录',extra?btn('delete:'+id,'删除','trash-2','danger'):'');
}
function showHistory(){
 modal('版本记录','<p>每次保存都会保留修改前的方案，最多 25 次。备份包含预订信息，请妥善保管。</p><div class="filters">'+btn('export','导出当前方案','download','outline')+btn('import','导入备份','upload','outline')+'</div>'+
 historyList.map((h,i)=>`<div class="line"><div><b>${esc(h.label)}前</b><p>${esc(h.time)} · ${money(total(h.data))}</p></div>${btn('restore:'+i,'恢复','rotate-ccw','sub')}</div>`).join('')+
 '<div class="line"><b>原始八日方案</b>'+btn('restore:base','恢复','rotate-ccw','sub')+'</div>');
}
function restore(data){
 modal('应用这个版本？','<p>'+esc(data.date)+' 出发，预计 '+money(total(data))+'。当前版本将保留在版本记录中。</p>',()=>change('切换方案',()=>{p=detailed(structuredClone(data));day=page=0}),'应用方案');
}
function validPlan(x){
 const str=v=>typeof v==='string'&&v.length<=1000,num=v=>Number.isFinite(v)&&v>=0&&v<1e8,idx=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
 const arr=(a,n,test)=>Array.isArray(a)&&a.length===n&&a.every(test);
 if(!x||x.schema!=='west-my-1'||!/^20\d\d-\d\d-\d\d$/.test(x.date)||x.date!==dateAt(x,0)||!num(x.limit)||!arr(x.titles,8,str)||!arr(x.short,8,str)||!arr(x.hotels,3,h=>str(h.name)&&num(h.cost))||!arr(x.mode,5,m=>idx(m,3))||!arr(x.fares,5,num)||!Array.isArray(x.checks)||!x.checks.every(i=>idx(i,8)))return false;
 if(!validProgress({choices:x.choices??{},completed:x.completed??[],checks:x.checks}))return false;
 const safe=a=>str(a.id)&&/^[a-z][a-z0-9]{0,32}$/.test(a.id)&&!(a.id in Object.prototype)&&str(a.name)&&num(a.cost);
 const clock=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
 if(!x.times||!Object.entries(x.times).every(([k,v])=>['1','3'].includes(k)&&arr(v,2,clock)&&v[0]<v[1]&&v[1]<='23:09'))return false;
 if(!Array.isArray(x.events)||!x.events.every(a=>safe(a)&&idx(a.day,8)&&Object.hasOwn(kinds,a.type)&&str(a.note)&&clock(a.start)&&clock(a.end)&&a.start<a.end&&idx(a.pic+1,10)&&(a.spot===undefined||idx(a.spot,spots.length)))||!Array.isArray(x.extra)||!x.extra.every(safe))return false;
 const ids=[...x.events,...x.extra].map(a=>a.id).concat(['h0','h1','h2','m0','m1','m2','m3','m4']);
 return new Set(ids).size===ids.length&&x.orders&&typeof x.orders==='object'&&Object.entries(x.orders).every(([id,o])=>ids.includes(id)&&num(o.paid)&&str(o.status)&&str(o.ref)&&str(o.note)&&str(o.stamp)&&Array.isArray(JSON.parse(o.stamp)));
}
$('#file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{if(file.size>1e6)throw Error();const data=JSON.parse(await file.text());if(data?.format==='west-progress-v1'&&validProgress(data)){
   return modal('载入勾选与偏好？','<p>将用文件里的记录替换当前勾选和兴趣选择。每日行程和订单不变。</p>',()=>applyProgress(data),'载入进度');
  }
  if(!validPlan(data))throw Error();restore(data)}catch{toast('无法读取，请选择本站导出的 JSON 备份')}
};
document.addEventListener('change',e=>{
 if(e.target.hasAttribute('data-job')){
  const id=e.target.dataset.job;
  change('更新旅行待办',()=>{const done=new Set(p.completed||[]);if(e.target.checked)done.add(id);else done.delete(id);p.completed=[...done]});
 }
 if(e.target.hasAttribute('data-check')){const i=+e.target.dataset.check;change('更新清单',()=>{p.checks=e.target.checked?[...p.checks,i]:p.checks.filter(a=>a!==i)})}
});
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-action]')?.dataset.action;if(!action)return;
 const [op,x,y]=action.split(':'),i=+x,j=+y;
 switch(op){
 case 'vote':return change('记录旅行偏好',()=>{p.choices??={};if(p.choices[x]===y)delete p.choices[x];else p.choices[x]=y});
 case 'linkfile':return linkProgress();
 case 'unlink':linkedFile=null;statusText('已停止本机文件同步，继续保存在浏览器');return render();
 case 'saveprogress':return exportProgress();
 case 'photo':return previewPhoto(e.target.closest('.thumbnail').querySelector('img'));
 case 'close':return dialog.close();
 case 'nav':page=i;dialog.close();render();window.scrollTo(0,0);return;
 case 'day':page=0;day=i;dialog.close();render();$('.chosen').scrollIntoView({block:'nearest',inline:'center'});return;
 case 'all':return modal('八天行程总览',p.titles.map((t,d)=>`<button type="button" class="overview" data-action="day:${d}"><b>D${d+1} · ${cn(d)} · ${esc(summary(d).title)}</b><p>${eventsFor(p,d).map(a=>esc(a.name)).join(' / ')||'自由安排'}</p>${festivalNote(d,true)}<small>${esc(stay(d)||'无住宿')}</small></button>`).join(''));
 case 'settings':return modal('编辑行程',field('出发日 · 保持八天七晚','date',p.date,'date')+field('两人预算上限（元）','limit',p.limit,'number')+'<p>上海出发，吉隆坡 2 晚、槟城 2 晚、兰卡威 3 晚，8 天 7 晚。调整日期会同步更新每天的安排、住宿日期和入境提醒，保留实际预订供核对。</p><div class="filters">'+btn('nav:1','调整景点','compass','outline')+btn('nav:2','住宿与交通','car','outline')+'</div>',v=>change('修改旅行设置',()=>{p.date=v.date;p.limit=+v.limit}));
 case 'rename':return modal('编辑当天',field('当日主题','title',summary(day).title)+field('总览简称','short',summary(day).name)+'<p>点击时间线上的活动可以修改日期、时间和费用。</p>',v=>change('更新当日主题',()=>{p.titles[day]=v.title;p.short[day]=v.short}));
 case 'swap':return modal('互换兰卡威两个整天？','<p>交换 '+cn(5)+' 和 '+cn(6)+' 的活动。酒店、返程前整理行李和送机安排不动。已有活动订单需要复核。</p>',()=>change('互换海岛游玩日',()=>swapIslandDays(p)),'互换活动');
 case 'city':cityFilter=i;filter='全部';return render();
 case 'transfer':return modal(legs[i],'<p>选择交通方式，可按出票信息修改时段。</p>'+modes[i].map(([n],j)=>btn('fare:'+i+':'+j,n+(p.mode[i]===j?' · 当前':'') ,'','line')).join(''));
 case 'filter':filter=x;return render();
 case 'spot':{const chosen=p.events.filter(e=>e.spot===i);return chosen.length?modal(spots[i][0],chosen.map(e=>btn('event:'+e.id,cn(e.day)+' · '+e.start+' 调整','pencil','line')).join('')+btn('more:'+i,'另加一次','plus','outline')):editEvent(attraction(i,uid()))}
 case 'more':return editEvent(attraction(i,uid()));
 case 'event':return editEvent(p.events.find(a=>a.id===x));
 case 'add':return editEvent(eventRow(uid(),day,'10:00','11:00','','自由活动',''));
 case 'delete':return modal('删除这项安排？','<p>关联的费用与预订也会移除。可以从版本记录恢复。</p>',()=>change('删除项目',()=>{p.events=p.events.filter(a=>a.id!==x);p.extra=p.extra.filter(a=>a.id!==x);delete p.orders[x]}),'确认删除');
 case 'hotel':return hotelForm(i);
 case 'fare':{
  const option=modes[i][j],chosen=p.mode[i]===j;
  const times=chosen&&p.times[i]?p.times[i]:option.slice(3,5);
  return modal(option[0],'<p>'+option[2]+'</p>'+field('两人合计（元）','fare',chosen?p.fares[i]:option[1],'number')+
  (i%2?pair(field('离开原酒店','start',times[0],'time'),field('抵达新酒店','end',times[1],'time')):'')+
  (j===2&&i!==3?'<label class="line check"><input type="checkbox" required>已核实当地驾照和保险</label>':''),v=>{
   if(i%2&&(v.start>=v.end||v.end>'23:09'))return toast('需在同一天到达，并预留 50 分钟入住。');
   change('调整交通',()=>{p.mode[i]=j;p.fares[i]=+v.fare;if(i%2)p.times[i]=[v.start,v.end]});
  });
 }
 case 'order':return orderForm(x);
 case 'extra':return modal('新增费用',field('费用名称','name')+field('两人合计（元）','cost',0,'number'),v=>change('新增费用',()=>p.extra.push({id:uid(),name:v.name,cost:+v.cost})));
 case 'history':return showHistory();
 case 'restore':return restore(x==='base'?initial():historyList[i].data);
 case 'export':{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));a.download='西马行程-'+p.date+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return}
 case 'import':return $('#file').click();
 }
});
render();
