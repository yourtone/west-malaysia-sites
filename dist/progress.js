// 进度文件只包含勾选和偏好，完整行程与私人订单仍使用原有备份功能。
const progressName='西马旅行进度.json';
let linkedFile, pendingWrites=Promise.resolve(), syncStatus='进度随勾选保存在本浏览器',revision=0;
function progressData(plan){
 const choices=plan.choices||{},completed=plan.completed||[];
 return {format:'west-progress-v1',date:plan.date,choices,completed,checks:plan.checks,
  interests:Object.entries(choices).map(([key,value])=>[choiceName(key,plan),value==='yes'?'想去':'不感兴趣']),
  finished:[...jobs.filter(([id])=>completed.includes(id)).map(j=>j[2]),...plan.checks.map(i=>prepJobs[i])]};
}
function choiceName(id,plan){
 if(id.startsWith('spot-'))return spots[+id.slice(5)]?.[0]||id;
 if(id.startsWith('fest-'))return festivalTips[+id.slice(5)]?.name||id;
 return plan.events.find(a=>'event-'+a.id===id)?.name||id;
}
function validProgress(x){
 return x&&typeof x.choices==='object'&&x.choices!==null&&!Array.isArray(x.choices)&&
 Object.entries(x.choices).every(([k,v])=>/^(spot-[0-9]+|fest-[013]|event-[a-z][a-z0-9]{0,32})$/.test(k)&&['yes','no'].includes(v))&&
 Array.isArray(x.completed)&&x.completed.every(k=>typeof k==='string'&&/^[a-z0-9]+$/.test(k))&&
 Array.isArray(x.checks)&&x.checks.every(i=>Number.isInteger(i)&&i>=0&&i<prepJobs.length);
}
function statusText(message){
 syncStatus=message;
 document?.querySelectorAll('[data-sync]').forEach(n=>n.textContent=message);
}
async function writeFile(handle,text){
 const stream=await handle.createWritable();
 try{await stream.write(text);await stream.close()}catch(err){try{await stream.abort()}catch{}throw err}
}
function queueProgress(){
 const text=JSON.stringify(progressData(p),null,2),current=++revision,link=linkedFile;
 statusText('正在保存进度…');
 pendingWrites=pendingWrites.then(async()=>{
  let local=false;
  try{
   if(navigator.storage?.getDirectory){
    const dir=await navigator.storage.getDirectory();
    await writeFile(await dir.getFileHandle(progressName,{create:true}),text);local=true;
   }
  }catch{}
  if(link&&link===linkedFile){
   try{
    if(await (await link.handle.getFile()).text()!==link.last)throw Error();
    await writeFile(link.handle,text);link.last=text;
    if(current===revision)statusText('已同步到本机 · '+link.handle.name);
   }catch{
    linkedFile=null;statusText('本机文件已变更或不可写，已停止同步。请检查后另存。');
   }
  }else if(current===revision)statusText(local?'已保存到浏览器内的进度文件':memoryOnly?'保存失败，请下载进度':'已保存到本浏览器');
 });
 return pendingWrites;
}
async function linkProgress(){
 try{
  const handle=await window.showSaveFilePicker({suggestedName:progressName,types:[{description:'西马旅行进度',accept:{'application/json':['.json']}}]});
  await pendingWrites;
  const last=await (await handle.getFile()).text();
  if(last.trim()){
   let other;
   try{other=JSON.parse(last)}catch{}
   if(other?.format!=='west-progress-v1'||!validProgress(other))return toast('请选择新文件，不会覆盖其他文件');
   if(!confirm('这个文件已有记录。要把文件里的兴趣和勾选载入网站，再继续同步吗？取消可保留现状。'))return;
   applyProgress(other);
  }
  linkedFile={handle,last};await queueProgress();render();
 }catch(e){if(e.name!=='AbortError')toast('无法连接本机文件，可用下载进度保存')}
}
function applyProgress(data){
 change('载入进度',()=>{p.choices={...data.choices};p.completed=[...new Set(data.completed)];p.checks=[...new Set(data.checks)]});
}
function exportProgress(){
 const a=document.createElement('a');a.download=progressName;
 a.href=URL.createObjectURL(new Blob([JSON.stringify(progressData(p),null,2)],{type:'application/json'}));a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function choiceButtons(id){
 const value=p.choices?.[id];
 return '<div class="votes" role="group" aria-label="'+esc(choiceName(id,p))+' 偏好">'+[['yes','想去'],['no','不感兴趣']].map(([v,text])=>
 '<button type="button" data-action="vote:'+id+':'+v+'" aria-pressed="'+(value===v)+'">'+(value===v?'✓ ':'')+text+'</button>').join('')+'</div>';
}
function taskList(rows){
 return rows.map(([id,d,s])=>'<label class="line check"><input type="checkbox" data-job="'+id+'" '+(p.completed?.includes(id)?'checked':'')+'><span>'+md(taskDay(id,d))+' · '+s+'</span></label>').join('');
}
function taskDay(id,d){
 const anchor={boat:'kilim',cable:'free'}[id];
 return p.events.find(a=>a.id===anchor)?.day??d;
}
function progressLink(){
 const count=jobs.filter(([id])=>p.completed?.includes(id)).length+p.checks.length;
 return btn('nav:5','偏好与待办 '+count+'/'+(jobs.length+prepJobs.length),'file-check-2','outline');
}
function progressPage(){
 const votes=Object.entries(p.choices||{});
 return header('偏好与待办','兴趣只记录你的选择。再次点击可撤销，待办打勾才代表完成。',btn('nav:0','回到当天','','outline'))+
 '<div class="paper block"><h3>我的选择</h3>'+['yes','no'].map((v,i)=>'<p><b>'+['想去','不感兴趣'][i]+'</b>　'+(votes.filter(a=>a[1]===v).map(a=>esc(choiceName(a[0],p))).join('、')||'还没有选择')+'</p>').join('')+
 '<p data-sync aria-live="polite">'+esc(syncStatus)+'</p><div class="filters">'+
 (window.showSaveFilePicker?btn(linkedFile?'unlink':'linkfile',linkedFile?'停止本机同步':'连接本机文件','save'):'')+
 btn('saveprogress','下载进度','download')+btn('import','载入进度','upload')+'</div>'+
 '<small>网站与空间各自保存。进度文件只含偏好和清单。桌面 Chrome 可选本机文件，本页打开期间自动写入。重开后可重新连接，其他浏览器可下载和载入 JSON。</small></div>'+
 '<div class="cols"><section class="paper block"><h3>预订与出发准备</h3>'+taskList(jobs)+'</section>'+
 '<section class="paper block"><h3>入境与行李</h3>'+prepJobs.map((s,i)=>'<label class="line check"><input type="checkbox" data-check="'+i+'" '+(p.checks.includes(i)?'checked':'')+'>'+s+'</label>').join('')+'</section></div>';
}
function areaCard(i){
 return '<div class="areaTip"><b>'+areas[i]+' · '+nights[i]+' 晚</b><p>'+areasGuide[i]+'</p>'+
 hotelRefs[i].map((slug,n)=>link('https://www.booking.com/hotel/my/'+slug+'.html',hotels[i][n][0])).join('　·　')+'</div>';
}
function timeDetails(e){
 return stageRows(p,e).map(([a,b,n])=>'<div class="stage"><b>'+a+'–'+b+'</b><span>'+esc(n)+'</span></div>').join('');
}
function gapAfter(e,next){
 const mins=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
 if(!next||e.end>=next.start)return '';
 return '<div class="gap">'+e.end+'–'+next.start+'　'+(next.id==='back'?'值机、安检和候机':'转场或休息')+' · '+(mins(next.start)-mins(e.end))+' 分钟</div>';
}
