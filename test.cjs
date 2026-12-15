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
click('nav:1');click('city:2');click('filter:海岛沙滩');click('spot:8');save({day:5,start:'16:00'});
assert.match(text(),/中央海滩/);assert.match(text(),/时段重叠/);
const data=state();assert.ok(w.validPlan(JSON.parse(JSON.stringify(data))));
assert.ok(!w.validPlan({...data,events:[{id:'bad'}]}));
assert.ok(!w.validPlan({...data,schema:1}));
click('history');click('restore:0');save();assert.equal(state().events.length,data.events.length-1);
click('history');click('restore:base');save();click('nav:4');assert.match(text(),/21,310/);
click('order:s6');save({status:1,ref:'Kilim'});click('nav:0');click('day:5');click('swap');save();
assert.match(get('article').textContent,/天空之桥/);
click('day:6');assert.match(get('article').textContent,/Kilim/);assert.match(text(),/整理行李/);assert.match(get('#alert').textContent,/1 项预订/);
click('day:4');click('transfer:3');click('fare:3:1');save();assert.match(text(),/陆路接驳/);assert.match(text(),/16:50/);
click('nav:2');click('fare:4:2');assert.ok(get('dialog input[type=checkbox]').required);click('close');
click('nav:0');click('day:3');click('event:s3');save({day:1});assert.match(text(),/与当天城市不符/);
click('settings');save({date:'2027-12-28'});assert.match(get('#banner').textContent,/2028年1月4日/);
assert.equal(errors.length,0);
console.log('Passed: 8 days, dates and year rollover, independent data, budget, hotel, transport times, city and time conflicts, weather swap, MDAC, saved orders and history.');
dom.window.close();
