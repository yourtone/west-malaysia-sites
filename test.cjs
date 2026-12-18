const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const errors=[], vc=new VirtualConsole();
vc.on('jsdomError',e=>{errors.push(e);console.error(e)});
const dom=new JSDOM(fs.readFileSync('release/WestMalaysia.html','utf8'),{
 runScripts:'dangerously',url:'https://example.test/',virtualConsole:vc,
 beforeParse(w){
 w.structuredClone=structuredClone;w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false};
 }
});
const w=dom.window,doc=w.document;
const get=s=>{const n=doc.querySelector(s);assert.ok(n,s);return n};
const click=a=>get('[data-action="'+a+'"]').click();
const state=()=>JSON.parse(w.localStorage.getItem('west-my-planner-v1')).p;
function save(data={}){
 for(const [k,v] of Object.entries(data))get('dialog [name="'+k+'"]').value=v;
 get('dialog button[type=submit]').click();
 assert.ok(!get('dialog').open,get('dialog').textContent);
}
const text=()=>get('main').textContent;
function checkPreview(selector){
 const thumb=get(selector),viewer=get('#viewer');
 assert.equal(thumb.closest('button').className,'thumbnail');
 thumb.click();
 assert.ok(viewer.open);
 assert.equal(get('dialog[aria-labelledby="dialogtitle"]').open,false);
 assert.ok(get('#viewer img').src===thumb.src);
 assert.ok(get('#photoTitle').textContent.includes(thumb.alt));
 get('#viewer button').click();
 assert.ok(!viewer.open);
}
checkPreview('.day:nth-child(2) img');
assert.match(get('.chosen').textContent,/DAY 1/);
checkPreview('.event img');
get('.event img').closest('.event').querySelector('h3 button').click();
assert.match(get('#dialogtitle').textContent,/调整活动/);
click('close');
get('.day:nth-child(2) .dayText').click();
assert.match(get('.chosen').textContent,/DAY 2/);
click('nav:1');checkPreview('.card img');
click('nav:2');checkPreview('.card img');
get('.card img').click();get('#viewer').click();assert.ok(!get('#viewer').open);
assert.equal(w.localStorage.length,0);
click('nav:0');
assert.equal(doc.querySelectorAll('.day').length,8);
for(let i=0;i<8;i++){
 click('day:'+i);
 assert.match(text(),new RegExp('DAY 0'+(i+1)));
 assert.ok(get('article img').src.startsWith('data:image/webp'));
 assert.doesNotMatch(text(),/时段重叠|亚庇|沙巴|昆达山/);
 assert.doesNotMatch(get('main').innerHTML,/undefined/);
 const tip=['捞生','高桩舞狮',null,'极乐寺亮灯'][i];
 assert.equal(doc.querySelectorAll('.festival').length,tip?1:0);
 if(tip)assert.match(get('.festival').textContent,new RegExp('春节可选'+tip));
 assert.doesNotMatch(get('.timeline').textContent,/捞生|高桩舞狮|极乐寺亮灯/);
}
click('all');assert.equal(doc.querySelectorAll('dialog .festLabel').length,3);click('close');
assert.match(get('#banner').textContent,/2027年2月7日 – 2月14日/);
click('nav:2');assert.match(text(),/02\/11 入住 · 02\/14 退房/);
click('nav:4');assert.match(text(),/21,310/);
click('order:h0');save({status:2,ref:'testOrder'});assert.equal(state().orders.h0.paid,1700);
click('settings');save({date:'2027-03-01'});assert.match(text(),/待复核/);assert.match(text(),/2027-03-08/);
click('nav:3');assert.match(text(),/2027-02-27/);
get('[data-check="4"]').click();
click('nav:2');click('hotel:0');save({name:'测试酒店',cost:500});click('fare:1:1');save({end:'17:00'});
click('nav:0');click('day:0');assert.match(text(),/测试酒店/);
assert.equal(doc.querySelector('.festival'),null);
click('day:2');assert.match(text(),/巴士/);assert.match(text(),/17:50/);assert.match(text(),/时段重叠/);
click('nav:4');assert.match(text(),/20,470/);
click('nav:1');click('city:2');click('filter:海岛沙滩');click('spot:8');click('more:8');save({day:5,start:'16:00'});
assert.match(text(),/中央海滩/);assert.match(text(),/时段重叠/);
const data=state();assert.ok(w.validPlan(JSON.parse(JSON.stringify(data))));
assert.ok(!w.validPlan({...data,events:[{id:'bad'}]}));
assert.ok(!w.validPlan({...data,schema:1}));
click('history');click('restore:0');save();assert.equal(state().events.length,data.events.length-1);
click('history');click('restore:base');save();click('nav:4');assert.match(text(),/21,310/);
const oldIsland=w.initial();
delete oldIsland.islandVersion;
w.swapIslandDays(oldIsland);
for(const a of [oldIsland.short,oldIsland.titles])[a[5],a[6]]=[a[6],a[5]];
Object.assign(oldIsland.events.find(e=>e.id==='boatdinner'),{start:'19:00',end:'20:15'});
oldIsland.checks=[3];oldIsland.completed=['boat'];oldIsland.choices={'spot-7':'yes'};
const dayOf=(p,id)=>p.events.find(e=>e.id===id).day;
const changed=structuredClone(oldIsland);
changed.events.find(e=>e.id==='s6').start='09:45';
assert.equal(dayOf(w.detailed(changed),'s6'),5);
const booked=structuredClone(oldIsland);
booked.orders.s6={ref:'test'};
assert.equal(dayOf(w.detailed(booked),'s6'),5);
const migrated=w.detailed(oldIsland);
assert.equal(dayOf(migrated,'s6'),6);assert.equal(dayOf(migrated,'s7'),5);
assert.equal(migrated.completed[0],'boat');assert.equal(migrated.checks[0],3);
assert.equal(migrated.choices['spot-7'],'yes');
assert.match(migrated.titles[5],/天空之桥/);
w.swapIslandDays(migrated);assert.equal(dayOf(w.detailed(migrated),'s6'),5);
click('order:s6');save({status:1,ref:'Kilim'});click('nav:0');
function verifyIsland(cableDay){
 for(const i of [5,6]){
  click('day:'+i);
  const cable=i===cableDay;
  assert.match(get('.heading').textContent,cable?/天空之桥/:/红树林/);
  assert.match(get('.timeline').textContent,cable?/东方村/:/Kilim/);
  assert.equal(get('.chosen img').src,get('.timeline img').src);
  assert.ok(get('.dayTasks [data-job='+(cable?'cable':'boat')+']'));
  assert.doesNotMatch(get('article').textContent,/时段重叠/);
  assert.equal(!!doc.querySelector('[data-action="event:pack"]'),i===6);
  assert.equal(doc.querySelectorAll('.timeline .node.plane').length,0);
  for(const id of cable?['cableout','cableback']:['kilim','boatback'])get('[data-action="event:'+id+'"] .node.car');
 }
}
verifyIsland(5);click('swap');save();verifyIsland(6);
assert.match(get('#alert').textContent,/1 项预订/);
click('day:5');click('swap');save();verifyIsland(5);
assert.equal(state().orders.s6.ref,'Kilim');
click('day:4');click('transfer:3');click('fare:3:1');save();assert.match(text(),/陆路接驳/);assert.match(text(),/16:50/);
click('nav:2');click('fare:4:2');assert.ok(get('dialog input[type=checkbox]').required);click('close');
click('nav:0');click('day:3');click('event:s3');save({day:1});assert.match(text(),/与当天城市不符/);
click('settings');save({date:'2027-12-28'});assert.match(get('#banner').textContent,/2028年1月4日/);
click('history');click('restore:base');save();
click('day:2');assert.match(text(),/EP9124/);assert.match(text(),/09:35–13:40/);
click('day:4');assert.match(text(),/13:30–14:05/);
click('transfer:3');click('fare:3:1');save();assert.doesNotMatch(text(),/AK6242|时段重叠/);
click('day:0');click('vote:fest-0:yes');assert.equal(state().choices['fest-0'],'yes');
click('day:1');click('vote:spot-0:no');assert.equal(state().choices['spot-0'],'no');
click('nav:5');get('[data-job=ets]').click();get('[data-check="4"]').click();
click('settings');save({date:'2027-03-01'});
assert.ok(state().checks.includes(4));assert.ok(state().completed.includes('ets'));
assert.ok(w.validProgress(w.progressData(state())));assert.ok(w.validPlan(state()));
assert.ok(!w.validProgress({checks:[],completed:[],choices:{'spot-0':'<a>'}}));
assert.match(text(),/湖滨植物园/);
const savedPlan=JSON.parse(w.localStorage.getItem('west-my-planner-v1'));
const second=new JSDOM(fs.readFileSync('release/WestMalaysia.html','utf8'),{
 runScripts:'dangerously',url:'https://example.test/',virtualConsole:vc,
 beforeParse(browser){browser.localStorage.setItem('west-my-planner-v1',JSON.stringify(savedPlan));browser.scrollTo=()=>{};browser.HTMLDialogElement.prototype.close=function(){this.open=false}}
});
second.window.document.querySelector('[data-action="nav:5"]').click();
assert.ok(second.window.document.querySelector('[data-job=ets]').checked);
assert.ok(second.window.document.querySelector('[data-check="4"]').checked);
assert.match(second.window.document.querySelector('main').textContent,/湖滨植物园/);
second.window.close();
assert.equal(errors.length,0);
console.log('Passed: 8 days, dates and year rollover, independent data, budget, hotel, transport times, city and time conflicts, weather swap, MDAC, saved orders and history.');
(async()=>{
 let content='',writes=0;
 const handle={name:'test.json',getFile:async()=>({text:async()=>content}),createWritable:async()=>({write:async s=>{content=s;writes++},close:async()=>{}})};
 w.showSaveFilePicker=async()=>handle;
 await w.linkProgress();
 get('[data-job=boat]').click();
 get('[data-job=hill]').click();
 await w.queueProgress();
 const backup=JSON.parse(content);
 assert.deepEqual(backup.completed,['ets','boat','hill']);assert.equal(backup.choices['spot-0'],'no');
 assert.ok(!content.includes('orders')&&writes>=3);
 content='external change';await w.queueProgress();assert.equal(content,'external change');
 console.log('Passed: preferences, reload, checklist, sequential file sync, external edit protection.');
 dom.window.close();
})().catch(e=>{console.error(e);process.exitCode=1});
