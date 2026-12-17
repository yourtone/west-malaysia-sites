const fs=require('node:fs');
const read=name=>fs.readFileSync('dist/'+name,'utf8');
const asset=name=>'data:image/webp;base64,'+fs.readFileSync('dist/assets/'+name+'.webp').toString('base64');
const css=read('style.css').replace('assets/west.webp',asset('west'));
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>');
const photos=Array.from({length:9},(_,i)=>asset(i));
for(const name of ['icons','plan','details','progress','app']){
 let code=read(name+'.js');
 if(name==='icons')code+='\nconst photos='+JSON.stringify(photos)+';';
 if(name==='app')code=code.replace('assets/${n}.webp','${photos[n]}');
 html=html.replace('<script src="'+name+'.js"></script>',()=>'<script>'+code+'</script>');
}
html+='\n<!--\n'+fs.readFileSync('LICENSE-lucide','utf8')+'\n-->';
fs.mkdirSync('release',{recursive:true});
fs.writeFileSync('release/WestMalaysia.html',html);
