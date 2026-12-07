/* ==== RV CC begin ==== */
/* ---------- PLAYERS → RIVALS (Joe, Dec 7 2026) ----------
   The extra players on the game's boards (game 1.25.8 and newer). Everything is in config/pop; the game (and this page)
   work out who has joined and every number they have from it with the same code (rv_core.js, window.RVC).
   - They join over time: a first group spread over a few days, then a steady trickle. Changing the trickle starts a new
     stretch from now on: the ones already here stay as they are.
   - Each one plays about 50-60 minutes on the days they play (some days they skip; some stop for good), in two sittings.
     Their numbers are what real players with that many minutes have (Learn from real players: by minutes played).
   - Records: a board's top number that hasn't moved in 2-3 weeks gets beaten by one of the strongest, by a little.
   - Only what pays out stays real: weekly titles, podium weeks, record themes and World Champion count real players only.
   This page is the only place they're marked; in the game they look like everyone else. */
S.rv={ld:false,err:null,cfg:null,busy:false,cal:'',q:'',ed:null,show:40,pv:'level',pvRows:null,pvBusy:false,pvErr:'',up:false,rampN:25,rampD:3,rate:1.5};
{const sec={k:'rivals',n:'Rivals',ic:'users',pages:[['rivals','Rivals','users']]};const i=SECTIONS.findIndex(s=>s.k==='inbox');SECTIONS.splice(i<0?SECTIONS.length:i,0,sec);SEC.rivals=sec;PAGE.rivals={sec:'rivals',n:'Rivals',ic:'users'}}
const RV_PV=[['level','Level','lb','xp'],['week','This week','lbw','wg'],['credits','Credits','lb','cr'],['svw','Survival (week)','svw','sv'],['sva','Survival record','sva','sv'],['ota','Overtime record','ota','ov'],['wha','World: Hauler','world','ha'],['wxp','World: XP this week','worldw','wxp']];
function rvCfg(){return S.rv.cfg}
function rvNow(){return Date.now()}
function rvNew(){return {on:false,seed:'of'+Math.floor(Math.random()*1e9).toString(36),segs:[],ov:{}}}
async function rvLoad(){const R=S.rv;R.err=null;R.noRules=false;try{const d=await DB.get('config/pop');R.cfg=d||rvNew();R.ld=true}
  catch(e){if(e&&e.code==='permission-denied'){R.noRules=true;R.cfg=rvNew()}else R.err=e;R.ld=true}soonRender()}
async function rvSave(msg){const R=S.rv;if(!R.cfg)return;if(R.noRules){toast('Can\'t save yet: publish the Firestore rules for 1.25.8 first (Game updates → Firestore rules)','err');return}R.busy=true;soonRender();try{await DB.set('config/pop',R.cfg);if(msg)toast(msg)}catch(e){toast(fsErr(e),'err')}finally{R.busy=false;soonRender()}}
function rvBots(t){const c=rvCfg();try{RVC.cs=[CS1.length,CS2.length]}catch(e){}return c?RVC.gen(c,t||rvNow()):[]}
function rvLook(b){const c=rvCfg();return RVC.look(c,c&&c.cal,b)}
function rvName(b){const L=rvLook(b);return L.dn||csName(L.c1,L.c2,L.n)||'Commander'}
function rvStatus(b,t){const C=RVC.cfgOf(rvCfg());if(b.born>t)return ['Joins '+rvWhen(b.born),'soft'];const o=(rvCfg().ov||{})[b.id]||{};if(o.pause&&t>=o.pause)return ['Paused','gold'];
  if(RVC.quit(C,b,t))return ['Stopped playing','soft'];if(RVC.playing(C,b,t))return ['Playing now','live'];return ['Active','soft']}
function rvWhen(t){const d=t-rvNow();const a=Math.abs(d);const s=a<HOUR?Math.round(a/MIN)+' min':a<DAY?Math.round(a/HOUR)+' h':Math.round(a/DAY)+' d';return d>=0?'in '+s:s+' ago'}
function rvNumIn(k,v,step,w){return '<input class="inp rvN" type="number" inputmode="decimal" step="'+(step||1)+'" data-rv="'+k+'" value="'+esc(String(v))+'"'+(w?' style="width:'+w+'px"':'')+'>'}
function rvField(label,inner,small){return '<label class="rvF"><span>'+label+(small?'<small>'+small+'</small>':'')+'</span><span class="rvFi">'+inner+'</span></label>'}
VIEWS.rivals=()=>{const R=S.rv;let h=head('Rivals','Extra players on the game\'s boards (game 1.25.8 and newer). They join over time, play about an hour a day, and climb like real players do. Only this page marks them.');
  if(!R.ld){rvLoad();return h+'<div class="load">Loading…</div>'}
  if(R.err)return h+'<div class="card errc"><b>Couldn\'t load config/pop</b><p class="sub">'+(R.err&&R.err.code==='permission-denied'?'The Firestore rules for game 1.25.8 aren\'t published yet. Copy them from Game updates → Firestore rules into the Firebase console, then reload.':esc(fsErr(R.err)))+'</p></div>';
  if(R.noRules)h+='<div class="banner" role="note">'+ic('bolt')+'<div><b>Look around: nothing saves yet.</b> The Firestore rules for game 1.25.8 aren\'t published. Copy them from Game updates → Firestore rules into the Firebase console, then reload.</div></div>';
  const c=RVC.cfgOf(R.cfg),t=rvNow();const all=rvBots(t+14*DAY);const here=all.filter(b=>b.born<=t),soon=all.filter(b=>b.born>t);
  const playing=here.filter(b=>RVC.playing(c,b,t)).length,stopped=here.filter(b=>RVC.quit(c,b,t)).length;
  // switch and the headline numbers
  h+='<div class="card"><div class="ph"><div><h2>'+(c.on?'On':'Off')+'</h2><div class="sub">'+(c.on?'Players see them on every board.':'Nobody sees them. Turn on to show them in the game.')+'</div></div>'+
    '<button class="btn sm'+(c.on?' danger':'')+'" data-act="rvOn"'+(R.busy?' disabled':'')+'>'+ic(c.on?'x':'check')+(c.on?'Turn off':'Turn on')+'</button></div>'+
    '<div class="rvTiles"><div><b>'+here.length+'</b><span>on the boards</span></div><div><b>'+playing+'</b><span>playing now</span></div><div><b>'+soon.length+'</b><span>joining in the next 14 days</span></div><div><b>'+stopped+'</b><span>stopped playing</span></div></div>'+
    (!c.cal?'<div class="banner" role="note">'+ic('bolt')+'<div><b>Learn from real players first.</b> Their numbers come from what real players with the same minutes played have.</div></div>':'')+'</div>';
  // what they learned from
  const cal=c.cal;h+='<div class="card"><div class="ph"><div><h2>Learned from real players</h2><div class="sub">'+(cal?'From '+cal.n+' players with a World Rankings entry and a save, '+rvWhen(cal.at)+'.'+(cal.mpd?' A real player plays about <b>'+Math.round(cal.mpd)+' min</b> on a day they play.':''):'Not yet.')+'</div></div>'+
    '<button class="btn sm sec" data-act="rvCal"'+(R.cal?' disabled':'')+'>'+ic('refresh')+(R.cal?esc(R.cal):(cal?'Learn again':'Learn now'))+'</button></div></div>';
  // joining
  const segs=(c.segs||[]).slice().sort((a,b)=>a.t0-b.t0);const flow=segs.filter(s=>s.k==='flow').pop();
  h+='<div class="card"><div class="ph"><div><h2>Joining</h2><div class="sub">'+(segs.length?segs.map(s=>s.k==='ramp'?s.n+' over '+s.d+' days from '+new Date(s.t0).toLocaleDateString():'about '+s.r+' a day from '+new Date(s.t0).toLocaleDateString()).join(' · '):'Nobody yet.')+'</div></div></div>';
  if(!segs.length)h+='<div class="rvGrid">'+rvField('First group',rvNumIn('rampN',R.rampN,1,80),'how many')+rvField('Spread over',rvNumIn('rampD',R.rampD,.5,80),'days')+rvField('Then a day',rvNumIn('rate',R.rate,.1,80),'new ones, on average')+'</div>'+
    '<div class="facts"><button class="btn" data-act="rvStart"'+(!c.cal||R.busy?' disabled':'')+'>'+ic('check')+'Start: they begin joining now</button></div>';
  else h+='<div class="rvGrid">'+rvField('New ones a day',rvNumIn('rate',R.rate!=null?R.rate:(flow?flow.r:1.5),.1,80),'from now on (0 stops new ones)')+rvField('At most',rvNumIn('max',c.max,10,90),'in all')+'</div><div class="facts"><button class="btn sm sec" data-act="rvRate"'+(R.busy?' disabled':'')+'>'+ic('check')+'Save</button><button class="btn sm sec" data-act="rvMore">'+ic('plus')+'Another group of 10 over 2 days</button></div>';
  h+='</div>';
  // how they play
  h+='<div class="card"><div class="ph"><div><h2>How they play</h2><div class="sub">For everyone, now and later. Their numbers move only while they\'re playing.</div></div></div><div class="rvGrid">'+
    rvField('Minutes a day',rvNumIn('mpd0',c.mpd[0],1,64)+' to '+rvNumIn('mpd1',c.mpd[1],1,64),'each has their own, in this range')+
    rvField('Day to day',rvNumIn('mj',c.mj,1,64),'± minutes')+rvField('Skip a day',rvNumIn('skip',Math.round(c.skip*100),1,64),'% chance (each their own, around this)')+
    rvField('Stop playing',rvNumIn('churn',Math.round(c.churn*1000)/10,.5,64),'% chance a week')+rvField('Already played',rvNumIn('hsP',Math.round(c.hsP*100),1,64),'% join with some days behind them')+
    rvField('Up to',rvNumIn('hsD1',c.hsD[1],1,64),'days already played')+rvField('Skill spread',rvNumIn('spread',c.spread,.1,64),'1 normal, 0 all alike, 2 wild')+'</div>'+
    '<div class="rvSub">Records</div><div class="rvGrid">'+rvField('Records',(c.rec.on?'<button class="btn sm sec" data-act="rvRec">On</button>':'<button class="btn sm sec" data-act="rvRec">Off</button>'),'a top number nobody has passed')+
    rvField('After',rvNumIn('recD0',c.rec.d[0],1,56)+' to '+rvNumIn('recD1',c.rec.d[1],1,56),'days unbeaten')+rvField('Beaten by',rvNumIn('recB0',Math.round(c.rec.b[0]*1000)/10,.5,56)+' to '+rvNumIn('recB1',Math.round(c.rec.b[1]*1000)/10,.5,56),'%')+
    rvField('Never more than',rvNumIn('recCap',Math.round(c.rec.cap*1000)/10,.5,56),'% over the real record')+'</div>'+
    '<div class="facts"><button class="btn sm" data-act="rvPlaySave"'+(R.busy?' disabled':'')+'>'+ic('check')+'Save</button></div></div>';
  // the board as players see it
  h+='<div class="card"><div class="ph"><div><h2>What players see</h2><div class="sub">The top 10, real players and rivals together (rivals marked here only).</div></div></div><div class="seg" role="group">'+RV_PV.map(p=>'<button data-act="rvPv" data-v="'+p[0]+'" aria-pressed="'+(R.pv===p[0])+'">'+p[1]+'</button>').join('')+'</div>'+
    '<div id="rvPv">'+rvPvHTML()+'</div></div>';
  // everyone
  const q=nameKey(R.q);let L=all.slice().sort((a,b)=>b.born-a.born);if(q)L=L.filter(b=>nameKey(rvName(b)).indexOf(q)>=0);
  h+='<div class="card"><div class="ph"><div><h2>Everyone</h2><div class="sub">Newest first. Tap one to change them.</div></div></div><div class="srch">'+ic('search')+'<input class="inp" data-rv="q" value="'+esc(R.q)+'" placeholder="Search names"></div><div class="tgList">'+
    (L.length?L.slice(0,R.show).map(b=>rvRowHTML(b,t)).join(''):'<div class="empty">Nobody yet.</div>')+'</div>'+(L.length>R.show?'<div class="facts"><button class="btn sm sec" data-act="rvShowMore">Show more ('+(L.length-R.show)+')</button></div>':'')+'</div>';
  return h};
function rvRowHTML(b,t){const c=RVC.cfgOf(rvCfg());const st=rvStatus(b,t);const M=RVC.mins(c,b,Math.max(t,b.born));const e=b.born<=t?RVC.entry(c,c.cal,b,'lb',t):null;const o=(c.ov||{})[b.id]||{};
  let h='<div class="tgItem rvRow'+(S.rv.ed===b.id?' on':'')+'"><button class="rvHit" data-act="rvEd" data-v="'+b.id+'"><span class="rvNm">'+esc(rvName(b))+'</span><span class="chip '+st[1]+'">'+esc(st[0])+'</span>'+
    '<span class="sub">'+(b.born<=t?'joined '+rvWhen(b.born)+' · '+(e?'Lv '+e.lv+' · ':'')+hrs(M*60)+' played · ':'')+Math.round(b.mpd)+' min a day · skill '+Math.round(b.q*100)+'</span></button></div>';
  if(S.rv.ed===b.id)h+=rvEdHTML(b,o,e);return h}
function rvEdHTML(b,o,e){return '<div class="card rvEd"><div class="rvGrid">'+rvField('Name','<input class="inp" maxlength="16" data-rv="eN" value="'+esc(o.n||rvName(b))+'">')+rvField('Skill',rvNumIn('eQ',Math.round(b.q*100),1,70),'1 to 99: where they sit among real players with the same minutes')+
  rvField('Minutes a day',rvNumIn('eM',Math.round(b.mpd),1,70))+rvField('Skip a day',rvNumIn('eS',Math.round(b.skip*100),1,70),'% chance')+'</div>'+
  (e?'<div class="sub" style="margin-top:8px">Now: Lv '+e.lv+' · '+fmtBig(e.xp)+' XP · '+fmtBig(e.cr)+' credits · '+(e.pr||0)+' prestige · galaxy $'+fmtBig(e.gv)+'</div>':'')+
  '<div class="facts"><button class="btn sm" data-act="rvEdSave" data-v="'+b.id+'">'+ic('check')+'Save</button>'+(o.pause?'<button class="btn sm sec" data-act="rvResume" data-v="'+b.id+'">Play again</button>':'<button class="btn sm sec" data-act="rvPause" data-v="'+b.id+'">Pause (stays on the boards)</button>')+
  '<button class="btn sm danger" data-act="rvDel" data-v="'+b.id+'">'+ic('trash')+'Take off the boards</button><button class="btn sm sec" data-act="rvEd" data-v="">Close</button></div></div>'}
// the preview: the real top 10 of a board, with theirs added the way the game adds them
function rvPvHTML(){const R=S.rv;if(R.pvErr)return '<div class="empty sm">'+esc(R.pvErr)+'</div>';if(!R.pvRows){if(!R.pvBusy)rvPvLoad();return '<div class="empty sm">Loading…</div>'}
  return '<div class="rvPvL">'+R.pvRows.map((x,i)=>'<div class="kv'+(x.bot?' rvBot':'')+'"><span>#'+(i+1)+' '+esc(x.n)+(x.bot?' <span class="chip gold">rival</span>':'')+'</span><b>'+esc(x.v)+'</b></div>').join('')+'</div>'}
async function rvPvLoad(){const R=S.rv;const P=RV_PV.find(p=>p[0]===R.pv);if(!P)return;R.pvBusy=true;R.pvErr='';const t=rvNow();const wk=RVC.weekOf(t);
  const col=P[2]==='lb'||P[2]==='world'||P[2]==='sva'||P[2]==='ota'?P[2]:P[2]+'_'+wk;const f=P[3];
  try{const real=await DB.query(col,{order:[f,'desc'],limit:10});const c=rvCfg();let cap={};
    if(/^(lb|world|sva|ota)$/.test(col)){const k=RVC.recKey(col,f);if(k&&real[0])cap[k]=+real[0].data[f]||0}
    const rows=real.map(x=>({n:x.data.dn||csName(x.data.c1,x.data.c2,x.data.n)||'Commander',val:+x.data[f]||0,bot:false}));
    for(const b of rvBots(t)){const e=RVC.entry(c,c.cal,b,col,t,null,cap);if(e&&e[f]>0)rows.push({n:e.dn||csName(e.c1,e.c2,e.n)||'Commander',val:e[f],bot:true})}
    rows.sort((a,b)=>b.val-a.val);R.pvRows=rows.slice(0,10).map(x=>Object.assign(x,{v:f==='sv'?'W'+Math.floor(x.val/1e5)+' · '+Math.floor((x.val%1e5)/60)+':'+String(x.val%60).padStart(2,'0'):f==='ov'?Math.floor(x.val/60)+':'+String(x.val%60).padStart(2,'0'):f==='wg'?'$'+fmtBig(x.val):fmtBig(x.val)}))}
  catch(e){R.pvErr='Couldn\'t read that board: '+fsErr(e)}finally{R.pvBusy=false;const el=$('#rvPv');if(el)el.innerHTML=rvPvHTML()}}
// learn from real players: World Rankings entries + play time from saves (+ the planet boards, names, themes and plaques)
async function rvReadAll(col){const out=[];let after=null;for(let i=0;i<200;i++){const r=await DB.query(col,{byId:true,after,limit:300});out.push(...r);if(r.length<300)break;after=r[r.length-1].id}return out}
async function rvCalibrate(){const R=S.rv;const step=m=>{R.cal=m;soonRender()};
  try{step('Reading the World Rankings…');const W=await rvReadAll('world');
    step('Reading play time…');const U=await rvReadAll('users');const play={};for(const u of U){const g=parseSave(u.data);const p=+(g&&g.stats&&g.stats.playSec)||0;if(p>0)play[u.id]=p}
    let hid={};try{(await DB.query('lbhide',{limit:500})).forEach(x=>{hid[x.id]=1})}catch(e){}
    const isBot=new Set(rvBots(rvNow()).map(b=>b.id));const rows=[];const th={},pq={};let dn=0,mp=[];
    for(const x of W){if(hid[x.id]||isBot.has(x.id))continue;const d=x.data||{};const ps=play[x.id];if(d.dn)dn++;
      const tk=d.th&&!/^(rec|worldchamp)/.test(d.th)?d.th:'-';th[tk]=(th[tk]||0)+1;const pk=d.pq&&!/^rec/.test(d.pq)?d.pq:'-';pq[pk]=(pq[pk]||0)+1;
      if(!(ps>0))continue;const f={};for(const k of RVC.WF){if(k==='sw'||k==='ss')continue;if(d[k]!=null)f[k]=+d[k]||0}if(d.sv){f.sw=Math.floor(d.sv/1e5);f.ss=d.sv%1e5}
      rows.push({uid:x.id,min:ps/60,f});if(d.dy>0)mp.push(ps/60/d.dy)}
    step('Reading the planet boards…');const byU={};rows.forEach(r=>{byU[r.uid]=r});const planets=[];
    for(let g=0;g<100;g+=10){const got=await Promise.all(Array.from({length:10},(_,k)=>DB.query('qsp/'+(g+k)+'/best',{limit:500}).catch(()=>[])));
      got.forEach((L,k)=>{const rs=L.filter(x=>byU[x.id]).map(x=>({min:byU[x.id].min,v:+x.data.v||0,bh:byU[x.id].f.bh||0}));if(rs.length)planets.push({pl:g+k,rows:rs})})}
    step('Reading names…');const taken={};try{(await rvReadAll('names')).forEach(x=>{taken[x.id]=1})}catch(e){}
    if(rows.length<3)throw new Error('Only '+rows.length+' real players have both a World Rankings entry and a save. It needs at least 3.');
    mp.sort((a,b)=>a-b);const cal=RVC.calibrate(rows,{planets,th:Object.entries(th),pq:Object.entries(pq),dnS:W.length?dn/W.length:.75,taken,mpd:mp.length?mp[mp.length>>1]:null});
    R.cfg.cal=cal;await rvSave('Learned from '+cal.n+' real players')}
  catch(e){toast(fsErr(e),'err')}finally{R.cal='';soonRender()}}
function rvNum(k){const el=document.querySelector('[data-rv="'+k+'"]');const v=el?parseFloat(el.value):NaN;return isFinite(v)?v:null}
Object.assign(ACT,{
  rvOn:async()=>{const c=S.rv.cfg;if(!c.on&&!c.cal){toast('Learn from real players first','err');return}if(!c.on&&!(c.segs||[]).length){toast('Start them joining first','err');return}
    if(c.on&&!await ask({title:'Turn the rivals off?',body:'They disappear from every board in the game within about 10 minutes. Turning them on again brings them back where they are.',ok:'Turn off'}))return;c.on=!c.on;await rvSave(c.on?'On: players see them within about 10 minutes':'Off')},
  rvCal:()=>rvCalibrate(),
  rvStart:async()=>{const R=S.rv,c=R.cfg;const n=Math.max(1,Math.min(200,Math.round(rvNum('rampN')||25))),d=Math.max(.5,Math.min(14,rvNum('rampD')||3)),r=Math.max(0,Math.min(20,rvNum('rate')||0));
    const t=rvNow();c.segs=[{id:'r'+t.toString(36),k:'ramp',t0:t,n,d}];if(r>0)c.segs.push({id:'f'+t.toString(36),k:'flow',t0:t+d*DAY,r});c.on=true;R.rate=r;await rvSave(n+' join over '+d+' days, then about '+r+' a day')},
  rvRate:async()=>{const R=S.rv,c=R.cfg;const r=Math.max(0,Math.min(20,rvNum('rate')??1.5)),mx=Math.max(0,Math.min(2000,Math.round(rvNum('max')??c.max)));const t=rvNow();
    c.segs=(c.segs||[]).concat([{id:'f'+t.toString(36),k:'flow',t0:t,r}]);c.max=mx;R.rate=r;await rvSave('About '+r+' new a day from now on')},
  rvMore:async()=>{const c=S.rv.cfg;const t=rvNow();const last=(c.segs||[]).filter(s=>s.k==='flow').pop();c.segs=(c.segs||[]).concat([{id:'r'+t.toString(36),k:'ramp',t0:t,n:10,d:2}]);if(last)c.segs.push({id:'f'+(t+1).toString(36),k:'flow',t0:t+2*DAY,r:last.r});await rvSave('10 more join over the next 2 days')},
  rvRec:()=>{const c=S.rv.cfg;c.rec=Object.assign({},RVC.DEF.rec,c.rec||{});c.rec.on=!c.rec.on;render()},
  rvPlaySave:async()=>{const c=S.rv.cfg;const n=(k,d)=>{const v=rvNum(k);return v==null?d:v};const C=RVC.cfgOf(c);
    c.mpd=[Math.max(0,n('mpd0',C.mpd[0])),Math.max(0,n('mpd1',C.mpd[1]))].sort((a,b)=>a-b);c.mj=Math.max(0,n('mj',C.mj));c.skip=Math.max(0,Math.min(.9,n('skip',C.skip*100)/100));
    c.churn=Math.max(0,Math.min(.5,n('churn',C.churn*100)/100));c.hsP=Math.max(0,Math.min(1,n('hsP',C.hsP*100)/100));c.hsD=[Math.min(C.hsD[0],n('hsD1',C.hsD[1])),Math.max(0,n('hsD1',C.hsD[1]))];c.spread=Math.max(0,Math.min(3,n('spread',C.spread)));
    c.rec=Object.assign({},C.rec,{d:[n('recD0',C.rec.d[0]),n('recD1',C.rec.d[1])].sort((a,b)=>a-b),b:[n('recB0',C.rec.b[0]*100)/100,n('recB1',C.rec.b[1]*100)/100].sort((a,b)=>a-b),cap:n('recCap',C.rec.cap*100)/100});
    await rvSave('Saved')},
  rvPv:el=>{S.rv.pv=el.dataset.v;S.rv.pvRows=null;render()},
  rvEd:el=>{S.rv.ed=el.dataset.v||null;render()},
  rvShowMore:()=>{S.rv.show+=60;render()},
  rvEdSave:async el=>{const id=el.dataset.v,c=S.rv.cfg;c.ov=c.ov||{};const o=c.ov[id]=Object.assign({},c.ov[id]||{});const nmEl=document.querySelector('[data-rv="eN"]');const nm=nmEl?nmEl.value.trim():'';
    if(nm){if(!RVC.okName(nm)){toast('Names: 3 to 16 letters, numbers, spaces, _ . -','err');return}o.n=nm}
    const q=rvNum('eQ'),m=rvNum('eM'),sk=rvNum('eS');if(q!=null)o.q=Math.max(1,Math.min(99,q))/100;if(m!=null)o.mpd=Math.max(0,Math.min(600,m));if(sk!=null)o.skip=Math.max(0,Math.min(95,sk))/100;await rvSave('Saved '+(o.n||''))},
  rvPause:async el=>{const c=S.rv.cfg;c.ov=c.ov||{};c.ov[el.dataset.v]=Object.assign({},c.ov[el.dataset.v]||{},{pause:rvNow()});await rvSave('Paused: they stay on the boards and stop climbing')},
  rvResume:async el=>{const c=S.rv.cfg;const o=Object.assign({},c.ov[el.dataset.v]||{});delete o.pause;c.ov[el.dataset.v]=o;await rvSave('Playing again')},
  rvDel:async el=>{if(!await ask({title:'Take them off the boards?',body:'They disappear from every board. This can\'t be undone from here.',ok:'Take off',danger:true}))return;const c=S.rv.cfg;c.ov=c.ov||{};c.ov[el.dataset.v]=Object.assign({},c.ov[el.dataset.v]||{},{del:1});S.rv.ed=null;await rvSave('Taken off')}});
document.addEventListener('input',e=>{const el=e.target,k=el.dataset&&el.dataset.rv;if(!k)return;if(k==='q'){S.rv.q=el.value;clearTimeout(S.rv.qT);S.rv.qT=setTimeout(()=>{render();const i=document.querySelector('[data-rv="q"]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250);return}
  if(k==='rampN'||k==='rampD'||k==='rate'){const v=parseFloat(el.value);if(isFinite(v))S.rv[k]=v}});
(function(){const st=document.createElement('style');st.textContent=`
.rvTiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}.rvTiles div{padding:10px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid var(--line);min-width:0}
.rvTiles b{display:block;font-size:20px;font-variant-numeric:tabular-nums}.rvTiles span{font-size:12px;color:var(--mu2)}
@media (max-width:560px){.rvTiles{grid-template-columns:repeat(2,minmax(0,1fr))}}
.rvGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px 16px;margin-top:12px}
.rvF{display:flex;flex-direction:column;gap:5px;min-width:0}.rvF>span:first-child{font-weight:700;font-size:13.5px}.rvF small{display:block;font-weight:500;font-size:12px;color:var(--mu2)}
.rvFi{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.rvN{min-height:38px;padding:6px 9px}
.rvSub{margin-top:16px;font-size:12px;font-weight:800;color:var(--mu2);text-transform:uppercase;letter-spacing:.06em}
.rvRow{padding:0}.rvHit{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;width:100%;padding:10px 12px;text-align:left;color:inherit;background:none;border:0;cursor:pointer;font:inherit}
.rvRow.on{border-color:var(--ac)}.rvNm{font-weight:800}.rvHit .sub{flex-basis:100%;margin:0}.rvEd{margin:-2px 0 6px}
.rvPvL{margin-top:10px}.rvPvL .kv span{min-width:0;overflow-wrap:anywhere}.rvBot span{color:var(--tx,#e8ecff)}
`;document.head.appendChild(st)})();
/* ==== RV CC end ==== */
