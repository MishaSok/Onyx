const $=id=>document.getElementById(id),send=s=>chrome.webview.postMessage(s),E=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={
graph:'M10 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0M11 8l-5 7m9-6 3 5M8 18l8-1',
table:'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',plus:'M12 5v14M5 12h14',minus:'M5 12h14',close:'M6 6l12 12M6 18 18 6',
folder:'M3 5h7l2 3h9v12H3z',search:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0M15 15l6 6',
file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',panel:'M3 4h18v16H3zM9 4v16',right:'M3 4h18v16H3zM15 4v16',
settings:'M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2M11 4v4m-5 2v4m8 2v4',
fit:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',eye:'M2 12Q12 -3 22 12Q12 27 2 12M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
bin:'M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7',
user:'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21v-2q0-5 8-5t8 5v2',
mail:'M3 5h18v14H3zM3 6l9 7 9-7',key:'M13 8a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0M14 11 3 22m2-2-2-2m6-2-2-2',
cloud:'M7 18a4.5 4.5 0 0 1-1-9 6 6 0 0 1 12 1 4 4 0 0 1 0 8z',
chat:'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5',game:'M7 6h10q4 0 5 12-1 4-6-2H8q-5 6-6 2Q3 6 7 6M6 11h4m-2-2v4m7-2h.2m2-2h.2',
card:'M2 5h20v14H2zM2 10h20M6 15h4',star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
code:'M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18',music:'M9 17V5l11-2v12M9 17a3 3 0 1 0-6 0 3 3 0 1 0 6 0M20 15a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
work:'M3 7h18v13H3zM9 7V4h6v3M3 12h18m-9-1v3',phone:'M6 2h12v20H6zM11 18h2',camera:'M3 7h4l2-3h6l2 3h4v13H3zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
shield:'M12 2l8 3v7q0 6-8 10-8-4-8-10V5zM8 12l3 3 5-6',home:'M2 11l10-9 10 9M5 9v12h14V9M10 21v-7h4v7',
heart:'M12 21C-8 7 7-2 12 7 17-2 32 7 12 21Z',play:'M6 3l15 9-15 9z',book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15'}
const I=k=>'<svg viewBox="0 0 24 24"><path d="'+(paths[k]||paths.user)+'"/></svg>', B=(k,t,act,cl='',txt='')=>'<button class="'+cl+'" title="'+t+'" aria-label="'+t+'" onclick="'+act+'">'+I(k)+txt+'</button>'
let state,A,a,mode='graph',query='',idx=0,dirty=false,timer,waiting=0,closing=false,preview=false,maskTimer
let filter=0,quickIndex=0
const find=id=>A.find(v=>v.id===id),visible=()=>A.filter(v=>(!filter||(filter===1?v.fav:!v.links.length))&&[v.name,v.user,...v.notes.flatMap(n=>[n.title,n.body])].join(' ').toLowerCase().includes(query.toLowerCase()))
function progress(t,p){if($('saveState')){$('saveState').textContent=t;$('saveState').classList.toggle('pending',p)}}
function changed(){if(!authorized||preview||training)return;progress('[[Saving]]…',true);dirty=true;clearTimeout(timer);timer=setTimeout(flush,370)}
function flush(){if(training)return;clearTimeout(timer);if(dirty&&!preview){waiting++;send(JSON.stringify(state))}dirty=false}
function theme(t){if(state.still)resetPulses();state.theme=t;document.body.dataset.theme=t;document.body.classList.toggle('still',!!state.still);send(t==='light'?'light':'dark')}
let authorized=false,gateMode='',locking=false,applying=false
let releaseState='idle',releaseVersion='',appVersion='1.0.2',lastActivity=0
const gate=$('gate'),intervals=[1,2,5,10,15,30,60]
function showGate(kind){
 gateMode=kind;authorized=false;locking=false
 if($('modal').open)$('modal').close()
 mask();$('shell').inert=true;gate.hidden=false
 const create=kind==='create'||kind==='migrate'
 $('gateBrand').src=brand
 $('gateTitle').textContent=kind==='broken'?'[[Cannot open this database]]':create?'[[Create a master password]]':'[[Unlock Onyx]]'
 $('gateHelp').textContent=kind==='broken'?'[[The database was left unchanged. Check access to your Windows profile.]]':create?
 (kind==='migrate'?'[[This will protect your existing data. Earlier versions will no longer open it.]] ':'')+
 '[[Use at least 12 characters. There is no password reset.]]':'[[Enter your master password to open your accounts.]]'
 $('gateForm').reset();$('gateForm').hidden=kind==='broken'
 $('confirmBox').hidden=!create;$('repeatPassword').disabled=!create
 $('master').autocomplete=create?'new-password':'off'
 $('gateSubmit').disabled=false
 $('gateSubmit').textContent=create?'[[Protect and open]]':'[[Unlock]]'
 $('gateError').textContent=''
 if(kind!=='broken')$('master').focus()
}
$('gateForm').onsubmit=e=>{
 e.preventDefault()
 if($('gateSubmit').disabled||gateMode==='broken')return
 const create=gateMode!=='unlock',field=$('master')
 if(create&&Array.from(field.value.trim()).length<12){$('gateError').textContent='[[Use at least 12 characters.]]';return}
 if(create&&field.value!==$('repeatPassword').value){$('gateError').textContent='[[Passwords do not match.]]';return}
 $('gateSubmit').disabled=true;$('gateError').textContent='[[Opening…]]'
 send('auth:'+field.value);$('gateForm').reset()
}
function openGate(){
 authorized=true;gate.hidden=true;$('shell').inert=false;lastActivity=performance.now()
 if(!preview)send('timeout:'+state.idleMinutes)
}
function lockNow(){
 if(preview||!authorized||locking||applying)return
 if(training)endTour()
 if($('modal').open)$('modal').close()
 locking=true;mask();stopMotion();resetPulses();cancelAnimationFrame(raf)
 $('shell').inert=true;gate.hidden=false;$('gateForm').hidden=true
 $('gateTitle').textContent='[[Locked]]';$('gateHelp').textContent=''
 flush();authorized=false;send('lock')
}
for(const type of ['pointermove','pointerdown','keydown','wheel','input']){
 document.addEventListener(type,e=>{
  if(!authorized||preview||!e.isTrusted||document.hidden)return
  const t=performance.now()
  if(t-lastActivity>500){lastActivity=t;send('activity')}
 },true)
}
const releaseText={
 checking:'[[Checking GitHub Releases…]]',current:'[[You have the latest version.]]',
 available:'[[Update available]]',downloading:'[[Downloading and verifying…]]',
 prepared:'[[Verified. Ready to restart.]]',
 checkError:'[[Could not check GitHub Releases. Try again later.]]',
 downloadError:'[[Download or integrity check failed. Nothing was installed.]]',
 installError:'[[Cannot replace the app. Move it to a writable folder and try again.]]'
}
function updateUI(){
 if(!authorized||preview)return
 const available=['available','prepared'].includes(releaseState)
 if($('versionBadge')){
  $('versionBadge').hidden=!available
  $('versionBadge').textContent=releaseVersion+' ↑'
 }
 if(!$('updateText'))return
 $('updateText').textContent=(releaseText[releaseState]||'GitHub Releases')+(available?' · '+releaseVersion:'')
 const btn=$('updateAction')
 btn.disabled=applying||['checking','downloading'].includes(releaseState)
 btn.textContent=available?'[[Update and restart]]':'[[Check for updates]]'
}
function installReady(){
 if(!applying||waiting||dirty||!authorized)return
 send('apply')
}
function updateClick(){
 if(!authorized||preview)return
 if(!['available','prepared'].includes(releaseState)){send('check');return}
 if(!confirm('[[Install the verified update and restart Onyx? Your master password will be required.]]'))return
 if(releaseState==='prepared')prepareRestart()
 else{releaseState='downloading';updateUI();send('download')}
}
function prepareRestart(){
 if(!authorized||locking||closing||applying)return
 if(training)endTour()
 applying=true;stopMotion();cancelAnimationFrame(raf);mask()
 $('shell').inert=true;updateUI();flush();installReady()
}
function securitySettings(){
 if(preview)return
 const section=document.createElement('section')
 section.innerHTML='<hr><h3>[[Security]]</h3><label for=idleMinutes>[[Lock after inactivity in Onyx]]</label><select id=idleMinutes>'+intervals.map(n=>'<option value="'+n+'">'+n+' [[min]]</option>').join('')+'</select><button id=lockNow class=tree>'+I('shield')+'[[Lock now]] · Ctrl + L</button><button class=tree id=rotateKey>'+I('shield')+'[[Change master password]]</button><hr><h3>[[Portable backups]]</h3><button class=tree id=saveCopy>'+I('folder')+'[[Create encrypted backup]]</button><button class=tree id=openCopy>'+I('file')+'[[Restore from backup]]</button><p class=muted role=status id=copyStatus></p><hr><h3>Onyx '+appVersion+'</h3><p class=muted id=updateText></p><button id=updateAction class=primary></button>'
 $('modal').prepend(section)
 $('idleMinutes').value=state.idleMinutes
 $('idleMinutes').onchange=e=>{state.idleMinutes=+e.target.value;send('timeout:'+state.idleMinutes);changed();flush()}
 $('rotateKey').onclick=()=>vaultForm('rotate')
 $('saveCopy').onclick=()=>send('vault:save')
 $('openCopy').onclick=()=>send('vault:open')
 $('lockNow').onclick=lockNow;$('updateAction').onclick=updateClick;updateUI()
}
let vaultBusy=false
const vaultText={
 wrong:'[[Incorrect current master password.]]',
 invalid:'[[Incorrect backup password or invalid backup. No changes were made.]]',
 exists:'[[Choose a new file name. Existing backups are never overwritten.]]',
 error:'[[Operation failed. Check file access and free space.]]',
 changed:'[[Master password changed. Existing backups retain their passwords.]]',
 created:'[[Encrypted backup created and verified.]]'
}
function vaultBack(){
 if(vaultBusy)return
 send('vault:cancel');settings()
}
function vaultForm(kind){
 const rotate=kind==='rotate',restore=kind==='import'
 const title=rotate?'[[Change master password]]':restore?'[[Restore from backup]]':'[[Create encrypted backup]]'
 const info=rotate?'[[Use at least 12 characters. Existing backups keep their original passwords.]]':
 restore?'[[Enter the master password for this computer and the password used to create the backup. Review the contents before replacing your data.]]':
 '[[Choose a separate password of at least 12 characters. You will need it on the other computer. It cannot be recovered.]]'
 const field=(id,label,fresh)=>'<label for="'+id+'">'+label+'</label><input id="'+id+'" type=password maxlength=1024 autocomplete="'+(fresh?'new-password':'off')+'" required>'
 $('modal').innerHTML='<form id=vaultForm autocomplete=off><h2>'+title+'</h2><p class=muted>'+info+'</p>'+
 field('currentKey','[[Current master password]]',false)+field('nextKey',rotate?'[[New master password]]':'[[Backup password]]',!restore)+
 (restore?'':field('confirmKey','[[Repeat password]]',true))+
 '<p id=vaultError role=alert></p><div class=row><button type=button onclick="vaultBack()">[[Cancel]]</button><div class=flex></div><button id=vaultGo class=primary>'+(rotate?'[[Change password]]':restore?'[[Review backup]]':'[[Create backup]]')+'</button></div></form>'
 $('modal').scrollTop=0;$('currentKey').focus()
 $('vaultForm').onsubmit=e=>{
  e.preventDefault()
  if(vaultBusy||!authorized)return
  const key=$('nextKey').value,current=$('currentKey').value
  if(!restore){
   if([...key].length<12)return $('vaultError').textContent='[[Use at least 12 characters.]]'
   if(key!==$('confirmKey').value)return $('vaultError').textContent='[[Passwords do not match.]]'
   if(key===current)return $('vaultError').textContent='[[Choose a password different from your current master password.]]'
  }
  flush();vaultBusy=true;$('vaultGo').disabled=true;$('vaultError').textContent='[[Working…]]'
  send('vault:'+kind+'\n'+current+'\n'+key)
  $('vaultForm').reset()
 }
}
function reviewBackup(raw){
 let summary
 try{
  const data=JSON.parse(raw),items=data.items,library=data.library??[]
  const isImage=v=>typeof v==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(v)
  const ids=new Set(items.map(v=>v.id)),icons=new Set(library)
  if(ids.size!==items.length||!Array.isArray(library)||!library.every(isImage))throw Error()
  if(data.forces&&Object.values(data.forces).some(v=>!Number.isFinite(v)))throw Error()
  if(data.theme!=null&&typeof data.theme!=='string')throw Error()
  let notes=0,links=0
  for(const v of items){
   if(!Number.isSafeInteger(v.id)||v.id<0||![v.x,v.y].every(Number.isFinite)||
     ![v.name,v.user,v.pass,v.icon??''].every(x=>typeof x==='string')||
     !v.notes.every(n=>typeof n.title==='string'&&typeof n.body==='string')||
     !v.links.every(id=>id!==v.id&&ids.has(id)))throw Error()
   if(v.image){if(!isImage(v.image))throw Error();icons.add(v.image)}
   notes+=v.notes.length;links+=v.links.filter(id=>id<v.id).length
  }
  summary=[['[[Accounts]]',items.length],['[[Notes]]',notes],['[[Links]]',links],['[[My icons]]',icons.size]]
 }catch{
  vaultBack();$('copyStatus').textContent=vaultText.invalid;return
 }
 $('modal').innerHTML='<section id=reviewCopy><h2>[[Restore from backup]]</h2>'+
 summary.map(([k,n])=>'<div class=row><span class=flex>'+k+'</span><b>'+n+'</b></div>').join('')+
 '<hr><p>[[This replaces all local accounts and settings. Onyx will keep an encrypted local snapshot and lock. Unlock with the current master password for this computer.]]</p><p id=vaultError role=alert></p><div class=row><button onclick="vaultBack()">[[Cancel]]</button><div class=flex></div><button id=vaultGo class=primary>[[Replace and lock]]</button></div></section>'
 $('vaultGo').onclick=()=>{vaultBusy=true;$('vaultGo').disabled=true;send('vault:commit')}
}
$('modal').addEventListener('cancel',e=>{if(vaultBusy)e.preventDefault()})
$('modal').addEventListener('close',()=>{
 if($('vaultForm')||$('reviewCopy')){
  $('modal').replaceChildren();send('vault:cancel')
 }
})
function securityMessage(s){
 if(s.startsWith('vault:')||s.startsWith('preview:')){
  vaultBusy=false
  if(!authorized||!$('modal').open)return true
  const result=s.slice(6)
  if(s.startsWith('preview:'))reviewBackup(s.slice(8))
  else if(result==='import'||result==='export')vaultForm(result)
  else if(result==='created'||result==='changed'){
   settings();$('copyStatus').textContent=vaultText[result];$('copyStatus').scrollIntoView({block:'nearest'})
  }else if(result!=='cancel'){
   if($('vaultGo'))$('vaultGo').disabled=false
   const status=$('vaultError')||$('copyStatus')
   if(status)status.textContent=vaultText[result]
  }
  return true
 }

 if(s.startsWith('gate:')){showGate(s.substring(5));return true}
 if(s==='auth:failed'){
  $('gateError').textContent=gateMode==='unlock'?'[[Incorrect password or unreadable database.]]':'[[Setup failed. Check disk access. Your original data is unchanged.]]'
  $('gateSubmit').disabled=false;$('master').focus();return true
 }
 if(s==='auth:resume'){openGate();dirty=true;flush();return true}
 if(s==='idle'){applying=false;lockNow();return true}
 if(s.startsWith('version:')){
  const requested=releaseState==='downloading'
  ;[,appVersion,releaseState,releaseVersion]=s.split(':')
  if(releaseState==='installError'){applying=false;$('shell').inert=!authorized}
  updateUI()
  if(requested&&releaseState==='prepared'&&authorized)prepareRestart()
  return true
 }
 return false
}

function settings(){
 $('modal').innerHTML='<h2>[[Settings]]</h2><label>[[Appearance]]</label>'+['dark','light','night','plum'].map((t,i)=>'<button class="tree '+(state.theme===t?'active':'')+'" onclick="theme(this.value);changed();settings()" value="'+t+'"><span style="background:'+['#ac8bff','#e1ddec','#69d8cd','#ef9cce'][i]+';width:16px;height:16px;border-radius:50%"></span>'+['[[Dark]]','[[Light]]','[[Midnight]]','[[Plum]]'][i]+'</button>').join('')+'<hr><label class=row><input type=checkbox style="width:auto" '+(!state.still?'checked':'')+' onchange="state.still=!this.checked;theme(state.theme);if(state.still)stopMotion();else wake();changed()"> [[Smooth animations]]</label><hr><label>[[Help]]</label><button id=replayTour class=tree onclick="startTour()">'+I('book')+'[[Take the tour]]</button>';securitySettings();show()}
function show(){if(!$('modal').open){if(training)$('modal').show();else $('modal').showModal()}}
$('modal').onclick=e=>{if(e.target===$('modal'))$('modal').close()}
const brand="data:image/png;base64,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"
const tour=$('tour')
let training=null,stage=0,focusTarget=null,tracking=0
const lessons=[
 ['#rail button[title="[[New account]]"]','[[Add an account]]','[[Click the highlighted plus on the left. We added a sample Mail account. All practice data disappears when you leave the tour]].'],
 ['#an','[[Enter a name]]','[[Name your second account, for example Cloud. Press]] Enter [[or use the button below. No login or password needed]].'],
 ['#linked button','[[Create a link]]','[[Click Link accounts in the details panel to choose which accounts belong together]].'],
 ['#choices button','[[Select Mail]]','[[Click the Mail row. You can select multiple accounts here]].'],
 ['#modal .primary','[[Confirm the link]]','[[Click Done. A line will appear between the two accounts]].'],
 ['#fav','[[Star this account]]','[[Click the star at the top of the panel. Favorites are protected from deletion, even in a batch]].'],
 ['#tabs button[title="[[Table]]"]','[[Open the table]]','[[Click Table above to see all accounts and the number of links for each one]].'],
 ['#tabs button[title="[[Graph]]"]','[[Return to the graph]]','[[Click Graph to see the connection between Mail and your practice account]].'],
 ['#graph','[[You know the basics]]','[[Your practice accounts will disappear. Your own data stays in place. To repeat the tour, open Settings]] → [[Take the tour at the bottom left]].']
]
function startTour(){resetPulses();
 if(training)return
 mask();if($('modal').open)$('modal').close()
 stopMotion();cancelAnimationFrame(raf);flush()
 training={state,a,mode,query,filter,idx,X,Y,z,anchor,multi,chosen:new Set(chosen),wasHidden,left:$('left').classList.contains('hide'),right:$('right').classList.contains('hide'),tree:$('tree').scrollTop,editor:$('editor').scrollTop}
 switchMulti(false);drag=null;hover=undefined;scene=null;currentLayout=''
 state={items:[{id:0,name:'[[Mail]]',user:'',pass:'',icon:'mail',links:[],notes:[],x:0,y:0}],library:[],frozen:true,still:state.still}
 A=state.items;a=null;idx=0;z=1;X=Y=0
 document.body.classList.add('guiding')
 $('left').classList.toggle('hide',innerWidth<890);$('right').classList.add('hide');$('editor').innerHTML=''
 resetFilter();refreshAccountList();tab('graph');progress('[[Practice mode]]',false)
 tour.hidden=false;guideStep(0);trackTarget()
}
function firstVisit(){
 if(!state.welcome)return
 state.welcome=false;changed();flush();startTour()
}
function endTour(){resetPulses();
 if(!training)return
 cancelAnimationFrame(tracking);cancelAnimationFrame(raf);stopMotion()
 if($('modal').open)$('modal').close()
 focusTarget?.classList.remove('spot');focusTarget=null
 tour.hidden=true;document.body.classList.remove('guiding')
 const t=training
 state=t.state;A=state.items;a=t.a;idx=t.idx;query=t.query;filter=t.filter;X=t.X;Y=t.Y;z=t.z
 $('q').value=query;currentLayout='';scene=null;hover=undefined;drag=null
 $('left').classList.toggle('hide',t.left);$('right').classList.toggle('hide',t.right)
 if(a)edit();else $('editor').innerHTML=''
 if(t.multi){switchMulti(true);chosen=t.chosen;anchor=t.anchor;wasHidden=t.wasHidden}
 refreshAccountList();tab(t.mode);stopMotion();$('tree').scrollTop=t.tree;$('editor').scrollTop=t.editor
 training=null;progress(dirty?'[[Save failed]]':waiting?'[[Saving]]…':'[[Saved]]',dirty||waiting>0)
}
function positionGuide(){
 if(!training||!focusTarget)return
 const r=focusTarget.getBoundingClientRect(),card=$('coach'),w=card.offsetWidth,h=card.offsetHeight
 const gap=20,cx=r.left+r.width/2,cy=r.top+r.height/2
 let x=cx-w/2,y=cy-h/2
 if(stage===8){
  x=innerWidth-w-12;y=(innerHeight-h)/2
 }else if(r.left>w+gap+10)x=r.left-w-gap
 else if(innerWidth-r.right>w+gap+10)x=r.right+gap
 else if(innerHeight-r.bottom>h+gap)y=r.bottom+gap
 else y=r.top-h-gap
 Object.assign(card.style,{left:Math.max(8,Math.min(x,innerWidth-w-8))+'px',top:Math.max(8,Math.min(y,innerHeight-h-8))+'px'})
 Object.assign($('light').style,{left:r.left-5+'px',top:r.top-5+'px',width:r.width+10+'px',height:r.height+10+'px'})
}
function trackTarget(){if(!training)return;cancelAnimationFrame(tracking);tracking=requestAnimationFrame(positionGuide)}
window.addEventListener("resize",trackTarget);document.addEventListener("scroll",trackTarget,true)
function guideStep(n){
 if(!training)return
 stage=n;focusTarget?.classList.remove('spot')
 const [selector,title,text]=lessons[n]
 focusTarget=document.querySelector(selector)
 if(!focusTarget){endTour();return}
 if(n!==8)focusTarget.classList.add('spot')
 const card=$('coach')
 card.innerHTML='<div class=row><small>[[TOUR]] · '+(n+1)+' / '+lessons.length+'</small><button id=skip>'+(n===8?'[[Close]]':'[[Skip]]')+'</button></div><div class=track><div style="width:'+((n+1)*100/lessons.length)+'%"></div></div><div class=fade><h2>'+title+'</h2><p>'+text+'</p></div>'+(n===1||n===8?'<button class=primary id=guideAction>'+(n===1?'[[Continue]]':'[[Finish tour]]')+'</button>':'')
 $('skip').onclick=endTour
 if(n===1){
  a.x=-92;a.y=40;A[0].x=92;A[0].y=-40;fit();
  const next=$('guideAction');next.disabled=!a.name.trim()
  focusTarget.addEventListener('input',()=>next.disabled=!a.name.trim())
  next.onclick=()=>{if(a.name.trim())guideStep(2)}
 }
 if(n===8){$('left').classList.add('hide');$('right').classList.add('hide');go(-Math.min(view.clientWidth*.26,165),0,.96);$('guideAction').onclick=endTour;$('guideAction').focus()}
 else {focusTarget.scrollIntoView({block:'nearest',inline:'nearest'});focusTarget.focus({preventScroll:true})}
 positionGuide()
}
function afterAction(){
 if(!training)return
 const done=[A.length===2&&!!a,false,$('modal').open,false,!!a?.links.includes(0)&&!$('modal').open,!!a?.fav,mode==='table',mode==='graph',false]
 done[3]=document.querySelector('#choices button')?.getAttribute('aria-pressed')==='true'
 if(done[stage])guideStep(stage+1)
}
document.addEventListener('click',e=>{
 if(!training||tour.contains(e.target))return
 if(stage===8||!focusTarget?.contains(e.target)){e.stopImmediatePropagation();e.preventDefault();return}
 const old=stage
 setTimeout(()=>{if(training&&stage===old)afterAction()},0)
},true)
document.addEventListener('keydown',e=>{
 if(!training)return
 if(e.ctrlKey&&e.code==='KeyL'){e.preventDefault();e.stopImmediatePropagation();lockNow();return}
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)endTour();return}
 if(e.key==='Tab'){
  e.preventDefault()
  const options=[stage===8?null:focusTarget,$('guideAction'),$('skip')].filter(el=>el&&!el.disabled)
  const i=options.indexOf(document.activeElement)
  options[(i+(e.shiftKey?-1:1)+options.length)%options.length].focus()
 }else if(stage===1&&e.target===focusTarget&&e.key==='Enter'&&!e.isComposing){e.preventDefault();$('guideAction').click()}
 else if(!tour.contains(e.target)&&e.target!==focusTarget)e.preventDefault()
 e.stopPropagation()
},true)



function shell(){
 $('rail').innerHTML='<img alt="Onyx" title="Onyx" src="'+brand+'">'+B('panel','[[Sidebar]]',"$('left').classList.toggle('hide')")+B('plus','[[New account]]','add()')+B('search','[[Quick switcher]] · Ctrl K','quick()')+B('graph','[[Graph]]',"tab('graph')")+B('table','[[Table]]',"tab('table')")+'<div class=flex></div>'+B('settings','[[Settings]]','settings()')
 $('left').innerHTML='<header>'+I('folder')+'<b class=flex>Onyx</b><button id=choose onclick="if(multi)endMulti();else{switchMulti(true);refreshAccountList();render()}">[[Select]]</button>'+B('plus','[[New account]]','add()')+'</header><div style="padding:13px 12px 4px"><input placeholder="[[Search]]…   Ctrl F" id=q oninput="query=this.value;refreshAccountList();render();fit()"></div><div id=filters></div><div class=scroll id=tree></div><footer>'+I('shield')+'<span class=flex id=saveState>[[Saved]]</span><button hidden id=versionBadge onclick="settings()"></button></footer>'
 $('rhead').innerHTML=I('file')+'<span class=flex>[[Account]]</span><button id=fav title="[[Add to favorites]]" onclick="favorite()">'+I('star')+'</button>'+B('close','[[Close panel]] (Esc)',"closeInspector()")
 refreshAccountList();tab(mode)
}
function resetFilter(){filter=0;query='';$('q').value=''}
function filterBy(i){filter=i;refreshAccountList();render();fit()}
function favorite(){a.fav=!a.fav;changed();refreshAccountList();render()}
function refreshAccountList(){
 if(multi)drawBatch()
 $('deleteAccountBtn').disabled=!!a?.fav
 $('deleteAccountBtn').innerHTML=a?.fav?I('shield')+'[[Favorite protected]]':I('bin')+'[[Delete account]]'
 $('deleteAccountBtn').title=a?.fav?'[[Remove from favorites before deleting]]':'[[Delete account]]'
 $('fav').classList.toggle('active',!!a?.fav)
 $('fav').title=a?.fav?'[[Remove from favorites]]':'[[Add to favorites]]'
 $('filters').innerHTML=['[[All]]','[[Favorites]]','[[Unlinked]]'].map((t,i)=>'<button class="'+(filter===i?'active':'')+'" onclick="filterBy('+i+')">'+t+'</button>').join('')
 const V=visible(),group=(items,t,k)=>items.length?'<div class=group>'+I(k)+'<span class=flex>'+t+'</span>'+items.length+'</div>'+items.map(v=>'<button class="tree '+(checked(v)?'active':'')+'" onclick="pickAccount('+v.id+',event,1)">'+markBox(v)+iconOf(v)+'<span class=name>'+E(v.name||'[[Untitled]]')+'</span><small title="[[Notes]]">'+(v.notes.length||'')+'</small></button>').join(''):''
 $('tree').innerHTML=group(V.filter(v=>v.fav),'[[Favorites]]','star')+group(V.filter(v=>!v.fav),'[[Accounts]]','folder')||'<p class=muted style="padding:10px">'+(A.length?'[[No results]]':'[[Your accounts will appear here]]')+'</p>'
}
function tab(m){
 mode=m;$('tabs').innerHTML=B('graph','[[Graph]]',"tab('graph')",'tab '+(m==='graph'?'on':''),'[[Graph]]')+B('table','[[Table]]',"tab('table')",'tab '+(m==='table'?'on':''),'[[Table]]')+'<div class=flex></div>'+B('search','[[Quick switcher]]','quick()','quick','Ctrl K')+B('right','[[Details]]',"if(multi)endMulti();else if(a){$('right').classList.toggle('hide');mask()}else if(A.length)select(A[0].id);else add()")
 render()
}
function select(id,center=false){switchMulti(false);if(innerWidth<890)$('left').classList.add('hide');
 a=find(id);if(!visible().includes(a))resetFilter();idx=0;$('right').classList.remove('hide');refreshAccountList();edit();render();if(center&&a)go(-a.x*z,-a.y*z,z)
}
function add(){
 resetFilter();let i=A.length,id=A.reduce((n,v)=>Math.max(n,v.id+1),0)
 let x,y;do{x=Math.cos(i*2.4)*115*Math.sqrt(i);y=Math.sin(i*2.4)*115*Math.sqrt(i++)}while(A.some(v=>Math.hypot(x-v.x,y-v.y)<104))
 A.push({id,x,y,name:'',icon:'user',user:'',pass:'',links:[],notes:[]});select(id);$('an').focus();changed();fit()
}
let multi=false,chosen=new Set(),anchor=null,wasHidden=true
function switchMulti(on){
 if(on===multi)return
 multi=on;chosen.clear();anchor=null
 if(on){wasHidden=$('right').classList.contains('hide');mask();$('right').classList.remove('hide')}
 else $('right').classList.toggle('hide',wasHidden||!a)
 $('right').classList.toggle('batch',on)
 $('choose').textContent=on?'[[Done]]':'[[Select]]'
 $('choose').classList.toggle('active',on)
}
function endMulti(){switchMulti(false);refreshAccountList();render()}
function chooseAll(){switchMulti(true);chosen=new Set(visible().map(v=>v.id));refreshAccountList();render()}
function pickAccount(id,e,from){
 if(!multi&&!e.ctrlKey&&!e.shiftKey){select(id,from==='tree');return}
 if(!multi){
  const old=a?.id;switchMulti(true)
  if(old!=null&&old!==id&&visible().includes(a)){chosen.add(old);anchor=old}
 }
 let V=visible()
 if(from==='tree')V.sort((x,y)=>Number(!!y.fav)-Number(!!x.fav))
 let l=V.findIndex(v=>v.id===anchor),r=V.findIndex(v=>v.id===id)
 if(e.shiftKey&&l>=0&&r>=0)for(let i=Math.min(l,r);i<=Math.max(l,r);i++)chosen.add(V[i].id)
 else{if(chosen.has(id))chosen.delete(id);else chosen.add(id);anchor=id}
 const scroll=view.firstElementChild?.scrollTop||0
 refreshAccountList();render()
 if(mode==='table')view.firstElementChild.scrollTop=scroll
}
function checked(v){return multi?chosen.has(v.id):a===v}
function markBox(v){return multi?'<span class="mark">'+(chosen.has(v.id)?'✓':'')+'</span>':''}
function selectedItems(){return A.filter(v=>chosen.has(v.id))}
function drawBatch(){
 const V=visible(),ids=new Set(V.map(v=>v.id))
 for(let i of chosen)if(!ids.has(i))chosen.delete(i)
 const items=selectedItems(),n=items.length,f=items.filter(v=>v.fav).length
 const bar=$('batch')
 bar.innerHTML='<header><b class=flex>[[Selected]]: '+n+'</b>'+B('close','[[End selection]]','endMulti()')+'</header><div class=scroll><div class=row><button class=active onclick="chooseAll()">[[All visible]] ('+V.length+')</button><button onclick="chosen.clear();anchor=null;refreshAccountList();render()">[[Clear selection]]</button></div><p class=muted style="margin:14px 0">[[Select accounts in the sidebar, table or graph]]. Shift [[selects a range]].</p><div id=picked></div><hr><div id=actions></div></div><footer><button id=batchDelete>[[Delete selected]]</button></footer>'
 $('picked').innerHTML=items.map(v=>'<button class=tree onclick="pickAccount('+v.id+',event,0)">'+iconOf(v)+'<span class=name>'+E(v.name||'[[Untitled]]')+'</span>'+(v.fav?I('star'):'')+I('close')+'</button>').join('')
 const action=(icon,title,fn,enabled)=>{
  const b=document.createElement('button');b.className='tree';b.innerHTML=I(icon)+title;b.disabled=!enabled;b.onclick=fn;$('actions').append(b)
 }
 action('star','[[Add to favorites]]',()=>applyMany('fav',true),n>f)
 action('star','[[Remove from favorites]]',()=>applyMany('fav',false),f>0)
 action('fit','[[Pin nodes]]',()=>applyMany('pinned',true),items.some(v=>!v.pinned))
 action('graph','[[Unpin nodes]]',()=>applyMany('pinned',false),items.some(v=>v.pinned))
 action('graph','[[Link to one account]]',openHub,n>1)
 if(f)$('actions').insertAdjacentHTML('beforeend','<p class=muted style="margin:15px 8px">[[Protected from deletion]]: '+f+' ([[favorites]])</p>')
 $('batchDelete').disabled=n===f
 $('batchDelete').textContent=f===n&&n?'[[Favorite protected]]':'[[Delete]] ('+(n-f)+')'
 $('batchDelete').onclick=()=>requestDelete(selectedItems())
}
function syncBatch(){
 if(a)edit()
 refreshAccountList();render();changed();flush()
}
function applyMany(key,value){
 for(let v of selectedItems())v[key]=value
 syncBatch();if(key==='pinned')wake()
}
function hubDialog(){
 const items=selectedItems(),d=$('modal')
 d.innerHTML='<h2>[[Which account should the others link to]]?</h2>'
 for(const v of items){
  let b=document.createElement('button');b.className='tree';b.innerHTML=iconOf(v)+'<span class=name>'+E(v.name||'[[Untitled]]')+' · '+E(v.user)+'</span>'
  b.onclick=()=>{for(const u of items)if(u!==v){
   if(!v.links.includes(u.id)){newEdge(v,u);v.links.push(u.id)}
   if(!u.links.includes(v.id))u.links.push(v.id)
  }d.close();if(filter===2)resetFilter();syncBatch();fit()};d.append(b)
 }
}
function openHub(){hubDialog();show()}
$('deleteAccountBtn').onclick=()=>{if(a&&!a.fav)requestDelete([a])}
function requestDelete(items){
 const eligible=items.filter(v=>!v.fav)
 if(!eligible.length)return
 mask()
 const d=$('modal')
 d.innerHTML='<h2>[[Delete accounts]] ('+eligible.length+')?</h2><div class=scroll style="max-height:32vh"></div><p class=muted style="line-height:1.6;margin:10px 0 20px">'+(items.length>eligible.length?'[[Favorites will be kept]]. ':'')+'[[The listed accounts, their notes and links will be deleted permanently]].</p><div class=row><button id=cancelDelete autofocus>[[Cancel]]</button><div class=flex></div><button id=confirmDelete>[[Delete]]</button></div>'
 d.querySelector('.scroll').innerHTML=eligible.map(v=>'<p style="overflow-wrap:anywhere">'+E(v.name||'[[Untitled]]')+' · '+E(v.user)+'</p>').join('')
 $('cancelDelete').onclick=()=>d.close()
 $('confirmDelete').onclick=()=>{
  d.close()
  const gone=new Set(eligible.filter(v=>!v.fav&&A.includes(v)).map(v=>v.id))
  if(!gone.size)return;resetPulses()
  stopMotion();cancelAnimationFrame(raf);hover=undefined
  for(let i=A.length-1;i>=0;i--)if(gone.has(A[i].id))A.splice(i,1)
  for(const v of A)v.links=v.links.filter(i=>!gone.has(i))
  if(a&&gone.has(a.id)){a=null;$('editor').innerHTML=''}
  switchMulti(false)
  if(!a)$('right').classList.add('hide')
  syncBatch()
 }
 show()
}
function rememberIcon(src){
 if(src&&src.startsWith('data:image/png;base64,')&&!state.library.includes(src))state.library.push(src)
}
function useSavedIcon(i){
 a.image=state.library[i];$('modal').close();edit();refreshAccountList();render();changed();flush()
}

function iconOf(v){return v.image?'<img alt="" style="width:19px;height:19px;border-radius:4px;object-fit:contain" src="'+E(v.image)+'">':I(v.icon)}
async function importIcon(input){
 const f=input.files[0],target=a;if(!f)return
 if(f.size>8000000||!['image/png','image/jpeg','image/webp'].includes(f.type)){alert('[[Choose]] PNG, JPEG [[or]] WebP [[up to]] 8 [[MB]].');return}
 try{
 const img=await createImageBitmap(f),c=document.createElement('canvas');c.width=c.height=72
 let k=72/Math.max(img.width,img.height),w=img.width*k,h=img.height*k
 c.getContext('2d').drawImage(img,(72-w)/2,(72-h)/2,w,h);img.close()
 if(a!==target)return;a.image=c.toDataURL('image/png');rememberIcon(a.image);$('modal').close();edit();refreshAccountList();render();changed()
 }catch{alert('[[Could not read the image]].')}
}
function icons(){
 $('modal').innerHTML='<h2>[[Node icon]]</h2><div class=grid>'+Object.keys(paths).slice(14).map(k=>B(k,k,"delete a.image;a.icon='"+k+"';$('modal').close();edit();refreshAccountList();render();changed()",!a.image&&k===a.icon?'active':'')).join('')+'</div><hr><label>[[Custom icon]] · PNG, JPEG [[or]] WebP</label><input type=file accept=image/png,image/jpeg,image/webp onchange=importIcon(this)>'+(state.library.length?'<hr><h3>[[My icons]]</h3><div class=grid id=myIcons>'+state.library.map((src,i)=>'<button title="[[Use icon]]" onclick="useSavedIcon('+i+')"><img width=30 height=30 src="'+E(src)+'"></button>').join('')+'</div>':'');show()
}
function closeInspector(){
 const panel=$('right')
 if(panel.contains(document.activeElement))document.activeElement.blur()
 mask();panel.classList.add('hide')
}
function mask(){if($('pw'))$('pw').type='password'}
window.onblur=mask
function reveal(){let p=$('pw');p.type=p.type==='password'?'text':'password';clearTimeout(maskTimer);maskTimer=setTimeout(mask,15000)}
function edit(){
 $('editor').innerHTML='<div class=fade><div class=row>'+B(a.icon||'user','[[Change icon]]','icons()','icon')+'<input id=an placeholder="[[Untitled]]" class=big oninput="a.name=this.value;changed();refreshAccountList();render()"></div><label>[[Login or email]]</label><input id=login autocomplete=off oninput="a.user=this.value;changed();render()"><label>[[Password]]</label><div class=row><input autocomplete=new-password id=pw type=password oninput="a.pass=this.value;changed()">'+B('eye','[[Show or hide]]','reveal()')+'</div><hr><div class=row><h3 class=flex>[[Links]]</h3>'+B('plus','[[Edit links]]','openAccountLinks()')+'</div><div id=linked></div><hr><div class=row><h3 class=flex>[[Notes]]</h3>'+B('plus','[[Add note]]','newNote()')+'</div><div id=notes></div></div>'
 if(a.image)document.querySelector("#editor .icon").innerHTML=iconOf(a);$('an').value=a.name;$('login').value=a.user;$('pw').value=a.pass
 $('linked').innerHTML=a.links.map(i=>'<button class=tree onclick="select('+i+',true)">'+iconOf(find(i))+'<span class=name>'+E(find(i).name||'[[Untitled]]')+'</span></button>').join('')||B('plus','[[Add link]]','openAccountLinks()','tree','[[Link accounts]]')
 notes();$('editor').scrollTop=0
}
function openAccountLinks(){
 const d=$('modal'),source=a,targets=A.filter(v=>v!==source)
 if(!source)return
 const selected=new Set(source.links)
 d.innerHTML='<h2>[[Account links]]</h2><p class=muted></p><div id=choices style="margin-top:12px;max-height:46vh;overflow:auto"></div><hr><div class=row><button id=cancelLink>[[Cancel]]</button><div class=flex></div><button class=primary>[[Done]]</button></div>'
 d.querySelector('p').textContent=targets.length?'[[Select accounts to link to]] «'+(source.name||'[[Untitled]]')+'».':'[[Add another account first]].'
 for(const v of targets){
  const b=document.createElement('button')
  b.type='button'
  function mark(){
   const on=selected.has(v.id)
   b.className=on?'tree active':'tree'
   b.setAttribute('aria-pressed',String(on))
   b.innerHTML=iconOf(v)+'<span class=name>'+E(v.name||'[[Untitled]]')+(v.user?' · '+E(v.user):'')+'</span>'+(on?'✓':'+')
  }
  mark();b.onclick=()=>{if(selected.has(v.id))selected.delete(v.id);else selected.add(v.id);mark()}
  $('choices').append(b)
 }
 $('cancelLink').onclick=()=>d.close()
 d.querySelector('.primary').onclick=()=>{
  d.close()
  if(!targets.length){add();return}
  if(selected.size===source.links.length&&source.links.every(id=>selected.has(id)))return
  for(const v of targets){
   const on=selected.has(v.id)
   if(on&&!v.links.includes(source.id)){newEdge(source,v);v.links.push(source.id)}
   if(!on){edgeFx.delete(edgeId(source,v));v.links=v.links.filter(id=>id!==source.id)}
  }
  source.links=Array.from(selected)
  if(filter===2||query)resetFilter()
  edit();refreshAccountList();render();if(mode==='graph')fit();changed();flush()
 }
 if(!targets.length)d.querySelector('.primary').textContent='[[Add account]]'
 show()
}
function newNote(){idx=a.notes.push({title:'',body:''})-1;notes();refreshAccountList();render();changed();$('nt').focus()}
function noteList(){$('nl').innerHTML=a.notes.map((n,i)=>'<button class="tree '+(idx===i?'active':'')+'" onclick="idx='+i+';notes()">'+I('file')+'<span class=name>'+E(n.title||'[[Note]] '+(i+1))+'</span></button>').join('')}
function notes(){
 if(!a.notes.length){$('notes').innerHTML=B('plus','[[Add note]]','newNote()','tree','[[New note]]');return}
 $('notes').innerHTML='<div id=nl style="max-height:140px;overflow:auto"></div><div class="box fade"><div class=row><input id=nt placeholder="[[Title]]" oninput="a.notes[idx].title=this.value;changed();noteList()">'+B('fit','[[Expand note]]','expandNote()')+B('bin','[[Delete note]]','deleteNote()')+'</div><textarea spellcheck=false id=bodyText placeholder="[[Start writing]]…" oninput="a.notes[idx].body=this.value;changed()"></textarea></div>'
 noteList();$('nt').value=a.notes[idx].title;$('bodyText').value=a.notes[idx].body;$('nl').scrollTop=Math.max(0,idx*32-90)
}
function deleteNote(){if(confirm('[[Delete this note]]?')){a.notes.splice(idx,1);idx=Math.max(0,idx-1);notes();refreshAccountList();changed();render()}}
let z=1,X=0,Y=0,raf,drag,hover,layoutFrame
const view=$('view')
let currentLayout=''
function networkArt(){
 const c='var(--cool)',w='var(--warm)'
 const gradient=(id,hue)=>'<radialGradient id="'+id+'"><stop stop-color="'+hue+'" stop-opacity=".29"/><stop offset="1" stop-color="'+hue+'" stop-opacity="0"/></radialGradient>'
 const disc=(id,hue)=>'<linearGradient id="'+id+'" x2=".35" y2="1"><stop stop-color="color-mix(in srgb,'+hue+' 74%,white)"/><stop offset="1" stop-color="color-mix(in srgb,'+hue+' 82%,#422284)"/></linearGradient>'
 let svg='<svg class="networkArt" viewBox="0 0 540 248" aria-hidden="true"><defs>'+gradient('violetGlow',c)+gradient('roseGlow',w)+disc('coolDisc',c)+disc('warmDisc',w)+'<linearGradient id="pair"><stop stop-color="'+c+'"/><stop offset="1" stop-color="'+w+'"/></linearGradient><filter id="soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3"/></filter></defs><g class="floatNet">'
 const at=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>'
 const circle=(r,fill,attr='')=>'<circle r="'+r+'" fill="'+fill+'" '+attr+'/>'
 const ring=(r,color,alpha=1)=>circle(r,'none','stroke="'+color+'" stroke-width="1.25" opacity="'+alpha+'"')
 const ping=(r,color,time)=>'<g class="ping" style="--time:'+time+'s">'+ring(r,color)+'</g>'
 function wire(d,color,start,time){
  let p='<path pathLength="1" d="'+d+'" stroke="'+color+'" stroke-width="1.8" class="trace" style="--wait:'+start+'s"/>'
  for(let width of [7,2.8])p+='<path pathLength="1" d="'+d+'" stroke="'+(width===7?color:'var(--text)')+'" stroke-width="'+width+'" class="spark" style="--time:'+time+'s" '+(width===7?'filter="url(#soft)"':'')+'/>'
  return p
 }
 svg+=at(205,116,circle(141,'url(#violetGlow)'))+at(335,130,circle(141,'url(#roseGlow)'))
 const routes=[
 [104,53,'mail',c,'M205 118C139 118 178 53 104 53',1.22],
 [65,170,'cloud',c,'M205 118C119 118 155 170 65 170',1.78],
 [475,78,'chat',w,'M335 130C420 130 386 78 475 78',2.52],
 [436,195,'work',w,'M335 130C401 130 362 195 436 195',3.08]]
 for(const [x,y,k,h,d,t] of routes)svg+=wire(d,h,t*.32,t)
 svg+=wire('M205 118C265 118 275 130 335 130','url(#pair)',.22,.42)
 for(let i=0;i<34;i++){
  const x=270+Math.cos(i*2.4)*(190+63*Math.sin(i*1.6)),y=124+Math.sin(i*2.4)*(98+10*Math.cos(i))
  svg+=at(x,y,'<g class="starlet" style="--wait:-'+(i*.31)+'s">'+circle(i%5===0?2:1.15,i%2?c:w,'opacity=".68"')+'</g>')
 }
 for(const [x,y,k,h,d,t] of routes){
  svg+=at(x,y,ping(24,h,t+1.06)+'<g class="pop" style="--wait:'+(t*.32+.36)+'s">'+circle(24,'var(--panel)')+circle(24,h,'opacity=".09"')+ring(24,h,.62)+'<path transform="translate(-11 -11) scale(.92)" stroke="'+h+'" stroke-width="1.8" d="'+paths[k]+'"/></g>')
 }
 for(const [x,y,h,id,t] of [[205,118,c,'coolDisc',0],[335,130,w,'warmDisc',.16]]){
  svg+=at(x,y,ping(43,h,t?1.42:.4)+'<g class="pop" style="--wait:'+t+'s">'+ring(45,h,.38)+circle(39,'var(--bg)')+circle(39,'url(#'+id+')')+ring(39,'white',.48)+'<g fill="#241b38"><circle cy="-9" r="10.5"/><path d="M-19 17C-19 0 19 0 19 17Q19 19 16 19H-16Q-19 19-19 17"/></g></g>')
 }
 svg+=at(270,124,'<g class="pop" style="--wait:.5s"><g class="core">'+circle(17,'var(--bg)')+ring(17,'url(#pair)',.85)+'<path transform="translate(-10 -10) scale(.83)" d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19" stroke="var(--text)" stroke-width="2.3"/></g></g>')
 return svg+'</g></svg>'
}

function render(){
 let V=visible()
 const key=mode+'|'+V.map(v=>v.id+':'+v.links.join(',')).join('|')
 const restart=key!==currentLayout;currentLayout=key
 if(restart){stopMotion();scene=null}
 if(!V.length){
 if(A.length)view.innerHTML='<div class="center fade">'+I('search')+'<h2>[[No matches]]</h2><p>[[Try another search]]</p>'+B('close','[[Reset filters]]','resetFilter();filterBy(0)','primary','[[Reset filters]]')+'</div>'
 else view.innerHTML='<div class="center welcome fade">'+networkArt()+'<h2>Onyx · [[Account graph]]</h2><p>[[Add your first account to start linking profiles]].</p>'+B('plus','[[Add account]]','add()','primary','[[Add account]]')+'</div>'
 return
 }
 if(mode==='table'){view.innerHTML='<div style="height:100%;overflow:auto;padding:16px"><table><thead><tr><th>[[Account]]</th><th>[[Login]]</th><th>[[Links]]</th><th>[[Notes]]</th></tr></thead><tbody>'+V.map(v=>'<tr data-id='+v.id+' class="'+(checked(v)?'active':'')+'" onclick="pickAccount('+v.id+',event,2)"><td><div class=row>'+markBox(v)+iconOf(v)+E(v.name||'[[Untitled]]')+'</div></td><td>'+E(v.user)+'</td><td>'+v.links.length+'</td><td>'+v.notes.length+'</td></tr>').join('')+'</tbody></table></div>';return}
 view.innerHTML='<svg id=graph></svg><div class=tools>'+B('settings','[[Graph physics]]','graphOptions()')+B('graph','[[Reorganize graph]]','arrange()')+B('fit','[[Fit graph]]','fit()')+B('plus','[[Zoom in]]','zoom(1.3)')+B('minus','[[Zoom out]]','zoom(0.77)')+'</div><div class=status id=status></div>';draw();if(restart&&!query&&!filter)wake(true)
}
const edgeFx=new Map(),quietMotion=matchMedia('(prefers-reduced-motion: reduce)')
let fxFrame=0
const edgeId=(p,q)=>Math.min(p.id,q.id)+':'+Math.max(p.id,q.id)
const pulseDefs='<defs><linearGradient id="tail"><stop stop-color="var(--accent)" stop-opacity="0"/><stop offset=".65" stop-color="var(--accent)"/><stop offset="1" stop-color="#fff"/></linearGradient><radialGradient id="beam"><stop stop-color="white" stop-opacity=".95"/><stop offset=".23" stop-color="var(--accent)" stop-opacity=".84"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></radialGradient></defs>'
function newEdge(source,target){
 if(!state.still&&!quietMotion.matches)edgeFx.set(edgeId(source,target),{source,target,start:null})
}
function clearPulse(f){
 if(!f.el)return
 for(const attr of ['stroke-dasharray','pathLength'])f.el.removeAttribute(attr)
 f.el.style.cssText=''
 f.layer.remove();f.el=f.layer=null
}
function resetPulses(){
 cancelAnimationFrame(fxFrame);fxFrame=0
 for(const f of edgeFx.values())clearPulse(f)
 edgeFx.clear()
}
quietMotion.addEventListener('change',()=>{if(quietMotion.matches)resetPulses()})
function bindPulses(){
 if(!edgeFx.size)return
 const now=performance.now()
 let rank=0
 for(const [el,p,q] of scene.lines){
  const f=edgeFx.get(edgeId(p,q))
  if(!f||!(p===f.source||q===f.source)||!(p===f.target||q===f.target))continue
  if(f.start===null)f.start=now+Math.min(650,rank++*105)
  f.el=el;f.reverse=p!==f.source
  el.setAttribute('pathLength','1')
  const layer=document.createElementNS('http://www.w3.org/2000/svg','g')
  layer.setAttribute('pointer-events','none')
  layer.setAttribute('class','linkFx')
  layer.innerHTML='<circle fill="none" stroke="var(--accent)" stroke-width="1.6"/><g><rect fill="url(#tail)" height="4" y="-2" rx="2"/><circle fill="url(#beam)" r="15"/><circle r="3.3" fill="white"/></g><circle fill="none" stroke="var(--accent)" stroke-width="2"/>'
  el.parentNode.insertBefore(layer,el.nextSibling);f.layer=layer
 }
 paintPulses()
}
const unit=x=>Math.max(0,Math.min(1,x))
function paintPulses(){
 if(!edgeFx.size)return
 const now=performance.now()
 let active=false
 for(const [key,f] of edgeFx){
  if(f.start===null)continue
  const t=now-f.start
  if(t>2000||!f.el?.isConnected||state.still||quietMotion.matches){
   clearPulse(f);edgeFx.delete(key);continue
  }
  active=true
  const a=f.source,b=f.target,x=a.x*z,y=a.y*z,dx=(b.x-a.x)*z,dy=(b.y-a.y)*z
  const len=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI
  const radius=v=>Math.max(7,Math.min(26,(14+Math.sqrt(v.links.length)*2)*Math.sqrt(z)))
  const r=radius(a),s=radius(b)
  const u=unit(t/770),portion=u*u*(3-2*u),glow=unit((t-1310)/690)
  f.el.setAttribute('stroke-dasharray',f.reverse?'0 '+(1-portion)+' '+portion+' 1':portion+' 1')
  f.el.style.stroke='color-mix(in srgb,var(--accent) '+(100-100*glow)+'%,'+f.el.getAttribute('stroke')+')'
  f.el.style.strokeWidth=String(2.4+(Number(f.el.getAttribute('stroke-width'))-2.4)*glow)
  f.el.style.opacity=String(unit(t/95)*(1+(Number(f.el.getAttribute('opacity'))-1)*glow))
  f.layer.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+')')
  const [origin,head,end]=f.layer.children
  const emit=unit(t/600),hit=unit((t-1330)/670)
  origin.setAttribute('r',r+20*(1-(1-emit)**3))
  origin.setAttribute('opacity',unit(t/65)*(1-emit)**2*.9)
  const v=unit((t-665)/735),p=v*v*(3-2*v)
  const pos=r+Math.max(0,len-r-s)*p,tail=Math.max(0,Math.min(74,pos-r))
  head.setAttribute('transform','translate('+pos+' 0)')
  head.setAttribute('opacity',Math.min(unit(v*8),unit((1-v)*9),unit((len-r-s)/20)))
  head.firstElementChild.setAttribute('x',-tail);head.firstElementChild.setAttribute('width',tail)
  end.setAttribute('cx',len);end.setAttribute('r',s+23*(1-(1-hit)**3))
  end.setAttribute('opacity',unit(hit*10)*(1-hit)**2)
 }
 if(active&&!fxFrame)fxFrame=requestAnimationFrame(()=>{fxFrame=0;paintPulses()})
}

function draw(){
 let g=$('graph');if(!g)return
 let V=visible(),ids=new Set(V.map(v=>v.id)),f=find(hover)||(multi?null:a),lines='',nodes='',edges=0,pairs=[],index=new Map(V.map(v=>[v.id,v]))
 for(let v of V){
 let x=v.x*z,y=v.y*z
 for(let i of v.links)if(i<v.id&&ids.has(i)){let u=index.get(i),hot=f===v||f===u;edges++;pairs.push([v,u]);lines+='<line x1="'+x+'" y1="'+y+'" x2="'+u.x*z+'" y2="'+u.y*z+'" stroke="var(--'+(hot?'accent':'edge')+')" opacity="'+(hot?.85:.65)+'" stroke-width="'+(hot?1.7:1.15)+'"/>'}
 let hot=multi?chosen.has(v.id):f===v,near=f?.links.includes(v.id),r=Math.max(7,Math.min(26,(14+Math.sqrt(v.links.length)*2)*Math.sqrt(z)))
 nodes+='<g data-id="'+v.id+'" class="node '+(hot?'selected':'')+'" transform="translate('+x+' '+y+')" opacity="'+(hover!=null&&!hot&&!near?.42:1)+'">'+(hot?'<circle r="'+(r+7)+'" fill="var(--sel)"/>':'')+'<circle r="'+r+'" fill="'+(hot?'var(--accent)':'var(--panel)')+'" stroke="'+(hot||near?'var(--accent)':'var(--node)')+'" stroke-width="1.5"/>'+(v.image?'<image href="'+E(v.image)+'" x="'+(-.73*r)+'" y="'+(-.73*r)+'" width="'+1.46*r+'" height="'+1.46*r+'"/>':'<path transform="scale('+r/20+') translate(-12 -12)" d="'+(paths[v.icon]||paths.user)+'" stroke="'+(hot?'var(--bg)':near?'var(--accent)':'var(--text)')+'" stroke-width="2" fill="none"/>')+(v.pinned?'<circle cx="'+(.7*r)+'" cy="'+(-.75*r)+'" r="5" stroke="var(--bg)" stroke-width="2" fill="#ffbe63"/>':'')+(z>.53||hot||near?'<text text-anchor="middle" y="'+(r+19)+'">'+E((v.name||'[[Untitled]]').slice(0,23))+'</text>':'')+'</g>'
 }
 g.innerHTML=(edgeFx.size?pulseDefs:'')+'<g transform="translate('+(view.clientWidth/2+X)+' '+(view.clientHeight/2+Y)+')">'+lines+nodes+'</g>'
 scene={nodes:Array.from(g.querySelectorAll('.node'),(el,i)=>[el,V[i]]),lines:Array.from(g.querySelectorAll('line'),(el,i)=>[el,...pairs[i]])}
 bindPulses();$('status').innerHTML='<span>'+Math.round(z*100)+'%</span><span>[[Nodes]]: '+V.length+'</span><span>[[Links]]: '+edges+'</span>'
}
function animate(fn,ms){let start=performance.now();function step(t){let p=state.still?1:Math.min(1,(t-start)/ms);fn(1-(1-p)**3);if(p<1)raf=requestAnimationFrame(step)}cancelAnimationFrame(raf);raf=requestAnimationFrame(step)}
function go(x,y,k){autoFit=false;let u=X,v=Y,w=z;animate(p=>{X=u+(x-u)*p;Y=v+(y-v)*p;z=w+(k-w)*p;draw()},260)}
function fit(){let V=visible();if(!V.length)return;let x=V.map(v=>v.x),y=V.map(v=>v.y),l=Math.min(...x),r=Math.max(...x),t=Math.min(...y),b=Math.max(...y),s=Math.max(.04,Math.min(1.25,(view.clientWidth-140)/(r-l||1),(view.clientHeight-158)/(b-t||1)));go(-(l+r)*s/2,-(t+b)*s/2,s)}
function zoom(f){let k=Math.max(.04,Math.min(4,z*f));go(X*k/z,Y*k/z,k)}
view.onwheel=e=>{if(!$('graph')||drag)return;autoFit=false;e.preventDefault();cancelAnimationFrame(raf);let k=Math.max(.04,Math.min(4,z*Math.exp(-e.deltaY*.0012))),r=view.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;X=x-(x-X)*k/z;Y=y-(y-Y)*k/z;z=k;draw()}
view.onpointerdown=e=>{if(e.button!==0||!e.target.closest('#graph'))return;autoFit=false;cancelAnimationFrame(raf);let v=find(Number(e.target.closest('[data-id]')?.dataset.id));drag={v,x:e.clientX,y:e.clientY,u:v?v.x:X,w:v?v.y:Y};view.setPointerCapture(e.pointerId)}
view.onpointermove=e=>{if(!drag){let id=e.target.closest('.node')?.dataset.id;if(String(hover)!==String(id)){hover=id==null?undefined:+id;draw()}return}
 let {v,x,y,u,w}=drag,dx=e.clientX-x,dy=e.clientY-y;if(Math.hypot(dx,dy)>3)drag.moved=true
 if(!drag.moved)return
 if(v){wake();v.x=u+dx/z;v.y=w+dy/z;if(state.frozen||state.still)v.manualPos=[v.x,v.y];changed();moveScene()}else{X=u+dx;Y=w+dy;draw()}}
view.onpointerup=(e={})=>{const d=drag;drag=null;hover=undefined;if(d?.v&&!d.moved)pickAccount(d.v.id,e,3);if(d?.v&&d.moved)wake();draw()}
view.onpointercancel=()=>{drag=null;if(sim)wake()}
view.onpointerleave=()=>{hover=undefined;draw()}
new ResizeObserver(draw).observe(view)
const defaults={gravity:45,repel:60,spring:55,distance:155}
const physics=()=>Object.assign({},defaults,state.forces)
let sim=null,frameId=0,scene=null,autoFit=false
function stopMotion(){
 cancelAnimationFrame(frameId);frameId=0
 if(sim?.moved)changed()
 sim=null;autoFit=false
}
function model(V){
 const points=V.map(v=>({v,dx:0,dy:0,fx:0,fy:0})),index=new Map(points.map(p=>[p.v.id,p])),edges=[]
 for(const p of points)for(const id of p.v.links)if(id<p.v.id&&index.has(id))edges.push([p,index.get(id)])
 return {points,edges,heat:1,age:0,last:0,remaining:0,moved:false}
}
function advance(m,opts,held){
 const {points,edges}=m,n=points.length
 const center=.000079*opts.gravity,charge=41*opts.repel,link=.00088*opts.spring
 for(const p of points){p.fx=-p.v.x*center;p.fy=-p.v.y*center}
 function repel(p,q){
  let x=p.v.x-q.v.x,y=p.v.y-q.v.y,d2=x*x+y*y
  if(d2<.0001){const phi=(p.v.id+q.v.id*7)*2.39996;x=Math.cos(phi);y=Math.sin(phi);d2=1}
  const d=Math.sqrt(d2),f=(charge/Math.max(900,d2)+Math.max(0,86-d)*.13)/d
  p.fx+=x*f;p.fy+=y*f;q.fx-=x*f;q.fy-=y*f
 }
 if(n<330){
  for(let i=0;i<n;i++)for(let j=0;j<i;j++)repel(points[i],points[j])
 }else{
  const bins=new Map()
  for(const p of points){
   const x=Math.floor(p.v.x/300),y=Math.floor(p.v.y/300)
   for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
    const group=bins.get(i+','+j);if(group)for(const q of group)repel(p,q)
   }
   const key=x+','+y;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(p)
  }
 }
 for(const [p,q] of edges){
  const x=q.v.x-p.v.x,y=q.v.y-p.v.y,d=Math.sqrt(x*x+y*y)||1
  const f=link*(1-opts.distance/d)/Math.sqrt(Math.min(p.v.links.length,q.v.links.length)||1)
  p.fx+=x*f;p.fy+=y*f;q.fx-=x*f;q.fy-=y*f
  if(n*edges.length<80000&&d>65)for(const r of points){
   if(r===p||r===q)continue
   const rx=r.v.x-p.v.x,ry=r.v.y-p.v.y,t=(rx*x+ry*y)/(d*d)
   if(t<.09||t>.91)continue
   const gap=(ry*x-rx*y)/d
   if(Math.abs(gap)>57)continue
   const force=(57-Math.abs(gap))*.052*(gap<0?-1:1)/d
   r.fx-=y*force;r.fy+=x*force
   p.fx+=y*force*(1-t);p.fy-=x*force*(1-t)
   q.fx+=y*force*t;q.fy-=x*force*t
  }
 }
 let peak=0
 for(const p of points){
  if(p.v===held||p.v.pinned){p.dx=p.dy=0;continue}
  p.dx=.8*p.dx+p.fx*m.heat;p.dy=.8*p.dy+p.fy*m.heat
  const speed=Math.hypot(p.dx,p.dy)
  if(speed>13){p.dx*=13/speed;p.dy*=13/speed}
  p.v.x+=p.dx;p.v.y+=p.dy;peak=Math.max(peak,speed)
 }
 m.moved ||= peak>.0001
 m.heat=held?.92:m.heat*.98
 m.age++
 return !held&&(m.age>225||(m.age>45&&peak<.023))
}
function moveScene(){
 if(!scene||!$('graph'))return
 for(const [el,v] of scene.nodes)el.setAttribute('transform','translate('+v.x*z+' '+v.y*z+')')
 for(const [el,v,u] of scene.lines){
  el.setAttribute('x1',v.x*z);el.setAttribute('y1',v.y*z)
  el.setAttribute('x2',u.x*z);el.setAttribute('y2',u.y*z)
 }
}
function tick(t){
 frameId=0
 if(!sim||!$('graph')||state.still||state.frozen){stopMotion();return}
 let m=sim,done=false
 m.remaining+=m.last?Math.min(50,t-m.last):1000/60;m.last=t
 const opts=physics()
 while(m.remaining>=1000/60&&!done){m.remaining-=1000/60;done=advance(m,opts,drag?.v)}
 moveScene()
 if(done){let shouldFit=autoFit;stopMotion();if(shouldFit)fit();return}
 frameId=requestAnimationFrame(tick)
}
function wake(fitLater=false){
 if(!state||!$('graph')||state.still||state.frozen)return
 if(!sim){
  const V=visible();if(V.length<2)return
  sim=model(V)
  for(const v of V)if(!v.manualPos)v.manualPos=[v.x,v.y]
 }
 sim.heat=1;sim.age=0;autoFit=fitLater
 if(!frameId)frameId=requestAnimationFrame(tick)
}
function arrange(){
 if(!state.still&&!state.frozen){wake(true);return}
 const m=model(visible()),opts=physics()
 for(let i=0;i<226;i++)if(advance(m,opts,null))break
 draw();fit();changed()
}
function graphOptions(){
 let d=$('modal'),opts=physics()
 d.innerHTML='<div class=row><h2 class=flex>[[Graph physics]]</h2>'+B('close','[[Close]]',"$('modal').close()")+'</div><label class=row><input style="width:auto" id=live type=checkbox> [[Node motion]]</label><div id=sliders></div><hr><p class=muted style="line-height:1.55">[[Right-click a node to pin or release it]].</p><hr><button id=restorePos>[[Restore original positions]]</button><button id=resetForce>[[Reset forces]]</button>'
 $('live').checked=!state.frozen&&!state.still
 $('live').onchange=e=>{state.frozen=!e.target.checked;if(!state.frozen){state.still=false;theme(state.theme);wake(true)}else stopMotion();changed()}
 for(const [k,title] of Object.entries({gravity:'[[Gravity]]',repel:'[[Repulsion]]',spring:'[[Link strength]]',distance:'[[Link distance]]'})){
  let row=document.createElement('label')
  row.innerHTML='<div class=row><span class=flex>'+title+'</span><output>'+opts[k]+'</output></div><input type=range style="accent-color:var(--accent);padding:0;margin:9px 0" min="'+(k==='distance'?80:0)+'" max="'+(k==='distance'?320:100)+'" value="'+opts[k]+'">'
  row.querySelector('input').oninput=e=>{row.querySelector('output').value=e.target.value;state.forces={...physics(),[k]:+e.target.value};wake(true);changed()}
  $('sliders').append(row)
 }
 $('restorePos').onclick=()=>{stopMotion();state.frozen=true;for(let v of A)if(v.manualPos){[v.x,v.y]=v.manualPos;delete v.manualPos}draw();fit();changed();d.close()}
 $('resetForce').onclick=()=>{state.forces={...defaults};changed();graphOptions();wake(true)}
 show()
}
view.oncontextmenu=e=>{
 let el=e.target.closest('.node');if(!el)return;e.preventDefault()
 let v=find(+el.dataset.id);v.pinned=!v.pinned;changed();draw();wake()
}

function expandNote(){
 let n=a.notes[idx],d=$('modal')
 d.className='large'
 d.innerHTML='<div class=row>'+I('file')+'<input id=fulltitle class=big placeholder="[[Title]]">'+B('close','[[Close]]',"$('modal').close()")+'</div><textarea id=fullbody spellcheck=false placeholder="[[Start writing]]…"></textarea>'
 $('fulltitle').value=n.title;$('fullbody').value=n.body
 $('fulltitle').oninput=e=>{n.title=e.target.value;$('nt').value=n.title;noteList();changed()}
 $('fullbody').oninput=e=>{n.body=e.target.value;$('bodyText').value=n.body;changed()}
 show();$('fullbody').focus()
}
$('modal').addEventListener('close',()=>{if(!$('modal').open)$('modal').className=''})
function quick(){
 if($('modal').open)return
 let d=$('modal');d.className='quickbox'
 d.innerHTML='<div class=row>'+I('search')+'<input id=quickQ placeholder="[[Account, login or note text]]">'+B('close','[[Close]]',"$('modal').close()")+'</div><div id=results></div><hr><small>↑ ↓ &nbsp; [[Select]] &nbsp; · &nbsp; Enter &nbsp; [[Open]] &nbsp; · &nbsp; Esc &nbsp; [[Close]]</small>'
 let results=$('results'),input=$('quickQ')
 function search(){
 let q=input.value.trim().toLowerCase(),out=[]
 for(let v of [...A].sort((a,b)=>Number(!!b.fav)-Number(!!a.fav))){
 if((v.name+' '+v.user).toLowerCase().includes(q))out.push([v,-1])
 if(q)v.notes.forEach((n,i)=>{if((n.title+' '+n.body).toLowerCase().includes(q))out.push([v,i])})
 }
 quickIndex=0;results.innerHTML=out.map(([v,i],j)=>'<button class="tree '+(j?'':'active')+'" onclick="jump('+v.id+','+i+')">'+(i<0?iconOf(v):I('file'))+'<span class=name>'+E(i<0?v.name||'[[Untitled]]':v.notes[i].title||'[[Note]] '+(i+1))+'</span><small class=name>'+E(i<0?v.user:v.name)+'</small></button>').join('')||'<small>[[No results]]</small>'
 }
 input.oninput=search;input.onkeydown=e=>{
 let b=results.querySelectorAll('button');if(!b.length)return
 if(e.key==='Enter'){e.preventDefault();b[quickIndex].click()}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();b[quickIndex].classList.remove('active');quickIndex=(quickIndex+(e.key==='ArrowDown'?1:-1)+b.length)%b.length;b[quickIndex].classList.add('active');b[quickIndex].scrollIntoView({block:'nearest'})}
 };search();show();input.focus()
}
function jump(id,i){$('modal').close();resetFilter();select(id,true);if(i>=0){idx=i;notes();expandNote()}}
document.onkeydown=e=>{
 if(!authorized)return
 if(e.ctrlKey&&e.code==='KeyL'){e.preventDefault();lockNow();return}
 if(training)return
 if(!$('modal').open){
  if(e.key==='Escape'&&!e.isComposing){
   if(e.repeat)return
   if(multi){e.preventDefault();endMulti();return}
   if(!$('right').classList.contains('hide')){e.preventDefault();closeInspector();return}
  }
  if(!e.target.matches('input,textarea,[contenteditable]')){
   if(e.ctrlKey&&e.code==='KeyA'){e.preventDefault();chooseAll();return}
   if(e.key==='Delete'&&multi){requestDelete(selectedItems());return}
  }
 }
if($('vaultForm')||$('reviewCopy'))return
if(e.ctrlKey&&e.code==='KeyK'){e.preventDefault();quick()}if(e.ctrlKey&&e.code==='KeyN'&&!$('modal').open){e.preventDefault();add()}if(e.ctrlKey&&e.code==='KeyS'){e.preventDefault();flush()}if(e.ctrlKey&&e.code==='KeyF'){e.preventDefault();$('left').classList.remove('hide');$('q').focus()}}
chrome.webview.addEventListener('message',e=>{
 let s=e.data
 if(securityMessage(s))return
 if(s==='closing'){if(training)endTour();stopMotion();closing=true;flush();if(!waiting)send('exit');return}
 if(s==='saved'){waiting--;if(applying){installReady();return}if(training&&!closing)return;if(!waiting&&!dirty)progress('[[Saved]]',false);if(closing&&!waiting)send('exit');return}
 if(s==='error'){waiting--;applying=false;$('shell').inert=!authorized;if(training)endTour();dirty=true;closing=false;progress('[[Save failed]]',true);alert('[[Could not save your data. Check free disk space and press]] Ctrl+S.');return}
 preview=s==='demo'||s==='demo-table'
 state=preview?{items:['[[Mail]]','[[Work]]','[[Photos]]','[[Music]]','[[Cloud]]','[[Messages]]','[[Games]]','[[Development]]','[[Calendar]]'].map((name,id)=>({name,id,user:['mail','studio','photos','music','cloud','chat','play','dev','calendar'][id]+'@example.test',pass:'',x:Math.cos(id*2.4)*108*Math.sqrt(id),y:Math.sin(id*2.4)*108*Math.sqrt(id),icon:['mail','work','camera','music','cloud','chat','game','code','star'][id],links:[[1,2,4,5],[0,7,8],[0,4], [6],[0,2],[0,6],[3,5],[1],[1]][id],notes:[{title:'[[Profile settings]]',body:'[[Primary address for notifications]].'},{title:'[[Change history]]',body:''}]}))}:JSON.parse(s)
 if(!intervals.includes(state.idleMinutes))state.idleMinutes=5
 openGate()
 A=state.items;state.library??=[];for(let v of A)rememberIcon(v.image);theme(state.theme||'dark');shell();updateUI();if(preview){
  state.frozen=true
  theme('plum')
  A[0].fav=A[1].fav=true
  const positions=[ [0,0],[64,-157],[-138,55],[115,189],[-150,-90],[115,42],[192,109],[188,-99],[-64,-202]]
  A.forEach((v,i)=>[v.x,v.y]=positions[i])
  select(0)
  if(s==='demo-table'){tab('table');$('right').classList.add('hide');chooseAll();chosen=new Set([1,4,7]);refreshAccountList();render()}
  setTimeout(()=>{fit();setTimeout(()=>send('shot'),500)},420)
 }else{fit();wake(true);firstVisit()}
})
send('ready')
