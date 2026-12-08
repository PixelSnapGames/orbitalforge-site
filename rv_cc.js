/* ==== RV CC begin ==== */
/* ---------- RIVALS (Joe, Dec 7 2026) ----------
   The extra players on the game's boards (game 1.25.8 and newer). Everything is in config/pop; the game (and this page)
   work out who has joined and every number they have from it with the same code (rv_core.js, window.RVC).
   - They join over time (a first group over some days, then a trickle) and each is a kind of player (tier): minutes a day,
     skill, how often they skip a day, and how much they play on each day of the week.
   - Each one can be changed: name, kind, theme, plaque, speed, minutes, weekday rates (or none), set days ("Dec 12: 3x",
     "Dec 13: off"), which boards they show on, whether they can set records, pause, take off.
   - A change never takes away what they have: it starts from now (ov[id].ck: where they were when it changed).
   - The boards: board/ is the game itself showing the real boards (copied in from here) with the rivals added the way the
     game adds them; RIVAL marks them there only. Tap one to change it.
   - Only what pays out stays real: weekly titles, podium weeks, record themes and World Champion count real players only. */
S.rv={ld:false,err:null,noRules:false,cfg:null,busy:false,cal:'',q:'',ed:null,show:40,vw:{b:'level',k:'',wk:false,g:3,st:'',at:0,planets:{}},add:{tier:'common'},open:{}};
{const sec={k:'rivals',n:'Rivals',ic:'users',pages:[['rivals','Rivals','users']]};const i=SECTIONS.findIndex(s=>s.k==='inbox');SECTIONS.splice(i<0?SECTIONS.length:i,0,sec);SEC.rivals=sec;PAGE.rivals={sec:'rivals',n:'Rivals',ic:'users'}}
const RV_WD=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const RV_MIX={common:6,slow:4,fast:4,speedy:3,ultra:2,legendary:1};
const RV_FAM=[['lb','Level & Credits'],['lbw','This week'],['sal','Salvage'],['world','World Rankings'],['qsp','Planet boards']];
const RV_WR=[['xp','Commander Level'],['cr','Credits'],['gv','Galaxy Value'],['pr','Prestige'],['mi','Miner'],['as','Rock Smasher'],['me','Meteor Catcher'],['sh','Shiny Hunter'],['bf','Booster Finder'],['ct','Contractor'],['co','Colonizer'],['re','Relic Hunter'],['rv','Rover Pilot'],['sm','Smelter'],['cf','Crafter'],['fg','Forge Master'],['dy','Dedicated'],['cl','Collector'],['sv','Survival'],['ot','Overtime'],['dd','Deep Diver'],['rb','Rock Breaker'],['hu','Hunter'],['ha','Hauler'],['bh','Big Haul'],['cb','Combo King']];
function rvNow(){return Date.now()}
function rvNew(){return {on:false,seed:'of'+Math.floor(Math.random()*1e9).toString(36),segs:[],ov:{},man:[],tiers:{}}}
// (Dec 7) older joining groups become campaigns: the same people at the same times (each ends where it used to)
function rvMigrate(c){if(!c||!Array.isArray(c.segs))return;const L=c.segs.filter(x=>x&&x.t0>0).sort((a,b)=>a.t0-b.t0);let nr=0,nw=0;
  for(let i=0;i<L.length;i++){const x=L[i];if(x.co)continue;let nx=null;for(let j=i+1;j<L.length;j++)if(!L[j].co){nx=L[j];break}
    if(nx&&!(x.stop>0&&x.stop<=nx.t0))x.stop=nx.t0;if(!x.id)x.id=RVC.segKey(x);x.co=1;if(!x.name)x.name=x.k==='ramp'?(nr++?'Wave '+(nr):'Launch wave'):x.k==='week'?(nw++?'Steady '+(nw+1):'Steady arrivals'):'Trickle'}}
async function rvLoad(){const R=S.rv;R.err=null;R.noRules=false;try{const d=RVC.unpack(await DB.get('config/pop'));R.cfg=d||rvNew();rvMigrate(R.cfg);R.ld=true}
  catch(e){if(e&&e.code==='permission-denied'){R.noRules=true;R.cfg=rvNew()}else R.err=e;R.ld=true}soonRender()}
async function rvSave(msg){const R=S.rv;if(!R.cfg)return;rvVwPush();if(R.noRules){toast('Shown on the boards here, but not saved: publish the Firestore rules for 1.25.8 first','warn');soonRender();return}
  R.cfg.hsP=0;R.cfg.hsD=[0,0];R.busy=true;soonRender();try{await DB.set('config/pop',RVC.pack(JSON.parse(JSON.stringify(R.cfg))));if(msg)toast(msg)}catch(e){toast(fsErr(e),'err')}finally{R.busy=false;soonRender()}}
function rvC(){return RVC.cfgOf(S.rv.cfg)}
function rvBots(t){try{RVC.cs=[CS1.length,CS2.length]}catch(e){}return S.rv.cfg?RVC.gen(S.rv.cfg,t||rvNow()):[]}
function rvLook(b){const c=S.rv.cfg;return RVC.look(c,c&&c.cal,b)}
function rvName(b){const L=rvLook(b);return L.dn||csName(L.c1,L.c2,L.n)||'Commander'}
function rvWhen(t){const d=t-rvNow();const a=Math.abs(d);const s=a<HOUR?Math.round(a/MIN)+' min':a<DAY?Math.round(a/HOUR)+' h':Math.round(a/DAY)+' d';return d>=0?'in '+s:s+' ago'}
function rvStatus(b,t){const C=rvC();if(b.born>t)return ['Joins '+rvWhen(b.born),'soft'];const o=(S.rv.cfg.ov||{})[b.id]||{};if(o.pause&&t>=o.pause)return ['Paused','gold'];
  if(RVC.quit(C,b,t))return ['Stopped playing','soft'];if(RVC.playing(C,b,t))return ['Playing now','live'];return ['Active','soft']}
// before a change: where each one is now, so the change starts from here (nothing they have goes down)
function rvKeep(pred){const c=S.rv.cfg,t=rvNow();const C=rvC();c.ov=c.ov||{};
  for(const b of RVC.gen(c,t)){if(b.born>=t||(pred&&!pred(b)))continue;const o=c.ov[b.id]=Object.assign({},c.ov[b.id]||{});
    o.ck=(o.ck||[]).concat([[t,Math.round(RVC.mins(C,b,t)*100)/100,RVC.days(C,b,t)]]).slice(-12)}}
function rvIn(k,v,step,w,attr){return '<input class="inp rvN" type="number" inputmode="decimal" step="'+(step||1)+'" data-rv="'+k+'" value="'+esc(v==null?'':String(v))+'"'+(w?' style="width:'+w+'px"':'')+(attr||'')+'>'}
function rvF(label,inner,small){return '<label class="rvF"><span>'+label+(small?'<small>'+small+'</small>':'')+'</span><span class="rvFi">'+inner+'</span></label>'}
function rvVal(k){const el=document.querySelector('[data-rv="'+k+'"]');return el?el.value:null}
function rvNum(k){const v=parseFloat(rvVal(k));return isFinite(v)?v:null}
function rvChk(k){const el=document.querySelector('[data-rv="'+k+'"]');return !!(el&&el.checked)}
function rvCard(k,title,sub,body,open){const o=S.rv.open[k]!=null?S.rv.open[k]:open;return '<div class="card rvCard"><button class="rvCH" data-act="rvTog" data-v="'+k+'" data-o="'+(o?1:0)+'"><span><h2>'+title+'</h2>'+(sub?'<span class="sub">'+sub+'</span>':'')+'</span>'+ic('down',o?'rvUp':'')+'</button>'+(o?'<div class="rvCB">'+body+'</div>':'')+'</div>'}

/* ---------- the page: simple first (Joe, Dec 7 13:32: "quick easy settings that make it impossible to get lost") ----------
   1. Getting started (until they're running): three steps, one button each.
   2. On/off and what's happening now.
   3. Quick settings: how many join a week, how fast everyone climbs, busier weekends, records. One tap each.
   4. The boards (the game itself); tap a rival there or in the list: their card, with one-tap controls.
   5. Everything else is under Advanced, closed. */
VIEWS.rivals=()=>{const R=S.rv;let h=head('Rivals','Extra players on the boards. Players see them as normal players; only this page marks them.');
  if(!R.ld){rvLoad();return h+'<div class="load">Loading…</div>'}
  if(R.err)return h+'<div class="card errc"><b>Couldn\'t load the rivals</b><p class="sub">'+esc(fsErr(R.err))+'</p></div>';
  if(R.noRules)h+='<div class="banner" role="note">'+ic('bolt')+'<div><b>Not saving yet.</b> Publish the Firestore rules (Game updates → Firestore rules). Until then you can try things here; they\'re gone when you reload.</div></div>';
  const c=rvC(),t=rvNow();const all=rvBots(t+30*DAY);const here=all.filter(b=>b.born<=t),soon=all.filter(b=>b.born>t&&b.born<t+7*DAY);
  const started=(c.segs||[]).length||(c.man||[]).length;
  if(!started||!c.cal){h+=rvSetupHTML(c);return h}
  const playing=here.filter(b=>RVC.playing(c,b,t)).length;
  h+='<div class="card rvStat"><div class="rvStatL"><span class="rvDot'+(c.on?' on':'')+'"></span><div><b>'+(c.on?'Rivals are on':'Rivals are off')+'</b><span class="sub">'+(c.on?here.length+' on the boards · '+playing+' playing now · '+soon.length+' joining this week':'Players don\'t see any rivals right now.')+'</span></div></div>'+
    '<button class="rvSw'+(c.on?' on':'')+'" data-act="rvOn" aria-pressed="'+!!c.on+'" aria-label="Rivals on or off"'+(R.busy?' disabled':'')+'><i></i></button></div>';
  const tab=R.tab||'camps';
  h+='<div class="seg rvTabs rvMainT" role="tablist">'+RV_TABS.map(x=>'<button data-act="rvTab" data-v="'+x[0]+'" aria-pressed="'+(tab===x[0])+'">'+x[1]+'</button>').join('')+'</div>';
  if(tab==='camps'){const x=R.camp?rvSeg(R.camp):null;h+=x&&!x.del?rvCampPage(c,t,all,x):rvCampsHTML(c,t,all)}
  else if(tab==='boards'){h+=rvBoardsHTML();if(R.ed){const b=all.find(y=>y.id===R.ed);if(b)h+=rvSheetHTML(b,t)}}
  else if(tab==='people'){if(R.ed){const b=all.find(y=>y.id===R.ed);if(b)h+=rvSheetHTML(b,t)}h+=rvPeopleHTML(all,t)}
  else h+=rvQuickHTML(c)+rvCard('adv','More settings','Kinds of players, names, adding one, everyone\'s week, records, learning.',rvAdvHTML(c,t,all),true);
  return h};
// 3b. CAMPAIGNS (Joe, Dec 7 18:22: "is there a way to control the campaigns like that as a object oriented group?")
// Each one brings its own group: a wave (some number over some days) or steady (some every week, maybe growing), from
// now or from a date, with its own mix of paces. They run side by side. On each: speed (everyone in it; nobody loses
// what they have), pause / play again, end arrivals (who's in keeps playing), remove (they leave the boards).
function rvCamps(c){return (c.segs||[]).filter(x=>x&&x.t0>0&&!x.del).sort((a,b)=>a.t0-b.t0)}
function rvSeg(id){return (S.rv.cfg.segs||[]).find(x=>x&&x.id===id)}
function rvDate(t){return new Date(t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}
function rvDay(t){return new Date(t).toLocaleDateString([],{month:'short',day:'numeric'})}
function rvAtIn(k){const v=rvVal(k);if(!v)return null;const t=new Date(v).getTime();return isFinite(t)&&t>rvNow()+60e3?t:null}
function rvMixTxt(c,mix){const T=c.tiers;const L=Object.entries(mix||{}).filter(([k,v])=>(+v||0)>0&&T[k]);if(!L.length)return 'Every pace';return L.map(([k,v])=>esc(T[k].n)+' '+v).join(' · ')}
function rvCampState(x,t,joined){if(x.t0>t)return 'sched';if(x.pause)return 'paused';if(x.stop>0&&x.stop<=t)return 'ended';if(x.k==='ramp'&&(joined>=(x.n|0)||x.t0+(+x.d||0)*DAY<=t))return 'done';return 'run'}
const RV_CST={sched:['Scheduled','#7cc4ff'],run:['Running','#5eead4'],paused:['Paused','#ffd166'],done:['All joined','#a9b6e8'],ended:['Arrivals ended','#a9b6e8']};
function rvCFormHTML(c){const d=S.rv.cNew;const T=c.tiers;const wave=d.k==='ramp';
  return '<div class="rvCForm"><div class="rvGrid">'+rvF('Name','<input class="inp" maxlength="32" data-rv="cN" value="'+esc(d.name)+'">')+
    rvF('Kind','<div class="seg rvChips"><button data-act="rvCKind" data-v="ramp" aria-pressed="'+wave+'">A wave</button><button data-act="rvCKind" data-v="week" aria-pressed="'+!wave+'">Steady</button></div>',wave?'a group joins over some days':'some join every week')+'</div>'+
    '<div class="rvGrid">'+(wave?rvF('Over',rvIn('cD',d.d,1,80),'days'):rvF('Each week',rvIn('cW',d.n,1,80),'new players')+rvF('Growing',rvIn('cG',d.g,1,80)+' %','more each week'))+
      rvF('Starts','<input class="inp rvWhen" type="datetime-local" data-rv="cAt" value="'+esc(d.at||'')+'">','empty: now')+'</div>'+
    '<div class="rvSub">'+(wave?'Who joins: how many of each pace':'Their paces: the mix (say 6 Common to 1 Legendary)')+'</div><div class="rvGrid">'+
      Object.entries(T).map(([k,x])=>rvF(esc(x.n),rvIn('cM_'+k,d.mix[k]||0,1,70),Math.round(x.mpd[0])+'–'+Math.round(x.mpd[1])+' min a day')).join('')+'</div>'+
    '<div class="facts"><button class="btn" data-act="rvCCreate"'+(S.rv.busy?' disabled':'')+'>'+ic('check')+'Create</button><button class="btn sec" data-act="rvCCancel">Cancel</button></div></div>'}
function rvCRead(){const d=S.rv.cNew;if(!d)return;const v=rvVal('cN');if(v!=null)d.name=v;const at=rvVal('cAt');if(at!=null)d.at=at;
  for(const [k,f] of [['cD','d'],['cW','n'],['cG','g']]){const x=rvNum(k);if(x!=null)d[f]=x}for(const k of Object.keys(rvC().tiers)){const x=rvNum('cM_'+k);if(x!=null)d.mix[k]=Math.max(0,Math.round(x))}}
// 3c. THE PAGE IN TABS; A CAMPAIGN'S OWN PAGES (Joe, Dec 7 18:58: "I don't see when they're coming. I don't see who's
// coming. I can't force one to just start right now ... granular control, but it's not like overly complicated ... create
// new rivals on the spot ... automated events ... like have a chance of this specific player beating up to 4 records that
// they are within 10% of ... it has to actually be structured ... like an object-oriented program and UI menu")
// - Tabs: Campaigns · Boards · Rivals · Settings.
// - A campaign opens on its own page: Overview (a timeline of every arrival, who's next, speed, pause / end / remove),
//   Rivals (everyone in it, joined and coming with their times; Join now; add one on the spot), Arrivals (its numbers,
//   start and pace mix), Rules (record runs, big days, breaks: each a switch and its numbers in a sentence).
const RV_TABS=[['camps','Campaigns'],['boards','Boards'],['people','Rivals'],['set','Settings']];
const RV_SUBS=[['over','Overview'],['ppl','Rivals'],['arr','Arrivals'],['rules','Rules']];
const RV_TC={slow:'#8796c4',common:'#8fd3ff',fast:'#5eead4',speedy:'#ffd166',ultra:'#ff8f3c',legendary:'#ff5d7a',weekend:'#c58bff'};
function rvTc(k){return RV_TC[k]||'#a9b6e8'}
function rvAtTxt(ts){const d=ts-rvNow();const tm=new Date(ts).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});if(d>0&&d<20*HOUR&&new Date(ts).getDate()===new Date().getDate())return 'today '+tm;
  return new Date(ts).toLocaleString([],{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}
function rvCampOf(b){return (S.rv.cfg.segs||[]).find(y=>y&&RVC.segKey(y)===b.key)||null}
function rvMine(all,x){const key=RVC.segKey(x);return all.filter(b=>b.key===key)}
function rvManIn(x){const key=RVC.segKey(x);return (S.rv.cfg.man||[]).filter(m=>m&&m.c===key).length}
function rvCampWhat(x,t){return x.k==='ramp'?'<b>'+(x.n|0)+'</b> over '+(+x.d||0)+' days':x.k==='week'?'<b>'+RVC.segWeekN(x,Math.max(t,x.t0))+'</b> a week'+(x.g?' · +'+Math.round(x.g*100)+'% each week':''):'a few a week'}
// the list
function rvCampsHTML(c,t,all){const R=S.rv;const L=rvCamps(c);
  let h='<div class="card rvCamps"><div class="rvCampsH"><div><h2>Campaigns</h2><span class="sub">Each brings its own group of players, side by side. Open one to see who\'s coming and when.</span></div><button class="btn sm" data-act="rvCNew"'+(R.cNew?' disabled':'')+'>'+ic('plus')+'New</button></div>';
  if(R.cNew)h+=rvCFormHTML(c);
  if(!L.length&&!R.cNew)h+='<div class="sub">No campaigns. Make one and players begin joining.</div>';
  for(const x of L.slice().reverse()){const mine=rvMine(all,x);const joined=mine.filter(b=>b.born<=t);const next=mine.filter(b=>b.born>t).sort((a,b)=>a.born-b.born)[0];
    const st=rvCampState(x,t,joined.length);const [stn,stc]=RV_CST[st];const total=x.k==='ramp'?(x.n|0)+rvManIn(x):null;const pct=total?Math.min(100,Math.round(joined.length/Math.max(1,total)*100)):null;
    h+='<button class="rvCampC st-'+st+'" style="--cs:'+stc+'" data-act="rvCOpen" data-c="'+esc(x.id)+'"><span class="rvCampTop"><b>'+esc(x.name||'Campaign')+'</b><span class="rvCampSt">'+stn+'</span></span>'+
      '<span class="sub">'+rvCampWhat(x,t)+' · '+(x.t0>t?'starts '+rvDate(x.t0):'from '+rvDay(x.t0))+'</span>'+(pct!=null?'<span class="rvBar"><i style="width:'+pct+'%"></i></span>':'')+
      '<span class="rvCampNx">'+joined.length+(total?' of '+total:'')+' joined'+(next&&st!=='ended'?' · next: <b>'+esc(rvName(next))+'</b>, '+esc(rvAtTxt(next.born)):'')+'</span><span class="rvChev" aria-hidden="true">›</span></button>'}
  return h+'</div>'}
// one campaign
function rvCampPage(c,t,all,x){const R=S.rv;const mine=rvMine(all,x);const joined=mine.filter(b=>b.born<=t);const st=rvCampState(x,t,joined.length);const [stn,stc]=RV_CST[st];const sub=R.csub||'over';const id=esc(x.id);
  let h='<div class="card rvCP" style="--cs:'+stc+'"><div class="rvCPH"><button class="btn sm sec" data-act="rvCBack">‹ Campaigns</button><span class="rvCampSt">'+stn+'</span></div>'+
    '<div class="rvCPT"><input class="inp" maxlength="32" data-rv="cpN" value="'+esc(x.name||'')+'" aria-label="Campaign name"><button class="btn sm sec" data-act="rvCRename" data-c="'+id+'">Rename</button></div>'+
    '<div class="sub">'+rvCampWhat(x,t)+' · '+(x.t0>t?'starts '+rvDate(x.t0):'from '+rvDay(x.t0))+' · '+rvMixTxt(c,x.mix)+'</div>'+
    '<div class="seg rvTabs rvSubT" role="tablist">'+RV_SUBS.map(y=>'<button data-act="rvCSub" data-v="'+y[0]+'" aria-pressed="'+(sub===y[0])+'">'+y[1]+'</button>').join('')+'</div>';
  h+=sub==='ppl'?rvCPeople(c,t,x,mine):sub==='arr'?rvCArrivals(c,t,x,mine,st):sub==='rules'?rvCRules(c,t,x):rvCOverview(c,t,x,mine,st);
  h+='</div>';
  if(R.ed){const b=mine.find(y=>y.id===R.ed);if(b)h+=rvSheetHTML(b,t)}
  return h}
// Overview: every arrival on a line, who's next, how it's going, and its controls
function rvCOverview(c,t,x,mine,st){const id=esc(x.id);const joined=mine.filter(b=>b.born<=t);const coming=mine.filter(b=>b.born>t).sort((a,b)=>a.born-b.born);const next=coming[0];
  const playing=joined.filter(b=>RVC.playing(c,b,t)).length;const lv=joined.map(b=>{const e=RVC.entry(c,c.cal,b,'lb',t);return e?e.lv:0}).filter(v=>v>0);
  const a=Math.min(x.t0,...mine.map(b=>b.born),t),z0=x.k==='ramp'?x.t0+(+x.d||1)*DAY:t+14*DAY;const z=Math.max(z0,...mine.map(b=>b.born),t+DAY);const A=x.k==='ramp'?a:Math.max(a,t-21*DAY);const pos=v=>Math.max(0,Math.min(100,(v-A)/Math.max(1,z-A)*100));
  let h='<div class="rvTL" role="img" aria-label="When each one joins"><i class="rvTLnow" style="left:'+pos(t).toFixed(2)+'%"></i>'+
    mine.filter(b=>b.born>=A).map(b=>'<button class="rvTLd'+(b.born<=t?' in':'')+'" style="left:'+pos(b.born).toFixed(2)+'%;--tc:'+rvTc(b.tier)+'" data-act="rvEd" data-v="'+b.id+'" title="'+esc(rvName(b)+' · '+rvAtTxt(b.born))+'" aria-label="'+esc(rvName(b))+'"></button>').join('')+
    '</div><div class="rvTLx"><span>'+esc(rvDay(A))+'</span><span>now</span><span>'+esc(rvDay(z))+'</span></div>';
  h+='<div class="rvStats"><span><b>'+joined.length+(x.k==='ramp'?'/'+((x.n|0)+rvManIn(x)):'')+'</b><small>joined</small></span><span><b>'+playing+'</b><small>playing now</small></span><span><b>'+(lv.length?Math.round(lv.reduce((p,q)=>p+q,0)/lv.length):'–')+'</b><small>average level</small></span><span><b>'+coming.length+'</b><small>coming'+(x.k==='week'?' (2 weeks)':'')+'</small></span></div>';
  if(next&&st!=='ended')h+='<div class="rvNext" style="--tc:'+rvTc(next.tier)+'"><i></i><div class="grow"><b>Next: '+esc(rvName(next))+'</b><span class="sub">'+esc((c.tiers[next.tier]||{}).n||'')+' · '+esc(rvAtTxt(next.born))+'</span></div><button class="btn sm" data-act="rvJoinNow" data-v="'+next.id+'">Join now</button></div>';
  if(st!=='sched'){const spv=x.sp==null?1:+x.sp;const sp=RV_SPEEDS.reduce((p,y)=>Math.abs(y[1]-spv)<Math.abs(p[1]-spv)?y:p);
    h+='<div class="rvQ rvCampQ"><div class="grow"><b>Speed</b><span class="sub">Everyone in it. Nobody loses what they have.</span></div><div class="seg rvChips">'+RV_SPEEDS.map(y=>'<button data-act="rvCSpeed" data-c="'+id+'" data-v="'+y[1]+'" aria-pressed="'+(y===sp)+'">'+y[0]+'</button>').join('')+'</div></div>'}
  h+='<div class="rvCampKeys">';
  if(st==='sched')h+='<button class="btn sm" data-act="rvCNow" data-c="'+id+'">Start now</button><button class="btn sm sec dangerT" data-act="rvCRemove" data-c="'+id+'">Delete</button>';
  else{h+='<button class="btn sm sec" data-act="'+(x.pause?'rvCResume':'rvCPause')+'" data-c="'+id+'">'+(x.pause?'Play again':'Pause everyone')+'</button>';
    if(!(x.stop>0&&x.stop<=t)&&st!=='done')h+='<button class="btn sm sec" data-act="rvCStop" data-c="'+id+'">End arrivals</button>';
    h+='<button class="btn sm sec dangerT" data-act="rvCRemove" data-c="'+id+'">Remove</button>'}
  return h+'</div>'}
// Rivals: everyone in it; Join now; one more on the spot
function rvCPeople(c,t,x,mine){const R=S.rv;const coming=mine.filter(b=>b.born>t).sort((a,b)=>a.born-b.born);const joined=mine.filter(b=>b.born<=t).sort((a,b)=>b.born-a.born);
  let h='<div class="rvAddC">';
  if(R.cAdd){const T=c.tiers;h+='<div class="rvGrid">'+rvF('Name','<input class="inp" maxlength="16" data-rv="caN" placeholder="Empty: from the list">')+
      rvF('Pace','<select class="inp" data-rv="caT">'+Object.entries(T).map(([k,y])=>'<option value="'+k+'"'+(k===(R.add.tier||'common')?' selected':'')+'>'+esc(y.n)+'</option>').join('')+'</select>')+
      rvF('Joins','<input class="inp rvWhen" type="datetime-local" data-rv="caAt">','empty: right now')+'</div><div class="facts"><button class="btn" data-act="rvCAdd" data-c="'+esc(x.id)+'">'+ic('plus')+'Add to '+esc(x.name||'campaign')+'</button><button class="btn sec" data-act="rvCAddT">Cancel</button></div>'}
  else h+='<button class="btn sm" data-act="rvCAddT">'+ic('plus')+'Add a rival</button>';
  h+='</div>';
  const li=(b,on)=>{const e=on?RVC.entry(c,c.cal,b,'lb',t):null;const stt=rvStatus(b,t);
    return '<div class="rvLi2'+(R.ed===b.id?' on':'')+'" style="--tc:'+rvTc(b.tier)+'"><button class="rvLiB" data-act="rvEd" data-v="'+b.id+'"><i class="rvPace"></i><span class="rvL2N">'+esc(rvName(b))+'</span><span class="rvL2S">'+esc((c.tiers[b.tier]||{}).n||'')+(e?' · Lv '+e.lv:'')+' · '+(on?'joined '+esc(rvWhen(b.born)):esc(rvAtTxt(b.born)))+'</span></button>'+
      (on?'<span class="chip '+stt[1]+'">'+esc(stt[0])+'</span>':'<button class="btn sm sec" data-act="rvJoinNow" data-v="'+b.id+'">Join now</button>')+'</div>'};
  if(coming.length)h+='<div class="rvSub">Coming ('+coming.length+(x.k==='week'?', next 2 weeks':'')+')</div><div class="rvList">'+coming.map(b=>li(b,false)).join('')+'</div>';
  h+='<div class="rvSub">On the boards ('+joined.length+')</div><div class="rvList">'+(joined.length?joined.map(b=>li(b,true)).join(''):'<div class="empty">Nobody yet.</div>')+'</div>';
  return h}
// Arrivals: its numbers, when, and the mix of paces
function rvCArrivals(c,t,x,mine,st){const id=esc(x.id);const T=c.tiers;let h='';
  if(st==='sched'){const R=S.rv;const d=R.cEdit&&R.cEdit.id===x.id?R.cEdit:(R.cEdit={id:x.id,k:x.k,name:x.name,d:x.d||7,n:x.k==='week'?x.n:2,g:Math.round((x.g||0)*100),at:'',mix:Object.assign({},x.mix||(x.k==='ramp'?{}:RV_MIX))});
    h+='<div class="sub">Not started yet: everything can change.</div><div class="rvGrid">'+(x.k==='ramp'?rvF('Over',rvIn('eD',d.d,1,80),'days'):rvF('Each week',rvIn('eW',d.n,1,80),'new players')+rvF('Growing',rvIn('eG',d.g,1,80)+' %','more each week'))+
      rvF('Starts','<input class="inp rvWhen" type="datetime-local" data-rv="eAt" value="'+esc(rvLocal(x.t0))+'">','')+'</div>'+
      '<div class="rvSub">'+(x.k==='ramp'?'Who joins: how many of each pace':'Their paces: the mix')+'</div><div class="rvGrid">'+Object.entries(T).map(([k,y])=>rvF(esc(y.n),rvIn('eM_'+k,d.mix[k]||0,1,70),Math.round(y.mpd[0])+'–'+Math.round(y.mpd[1])+' min a day')).join('')+'</div>'+
      '<div class="facts"><button class="btn" data-act="rvCArrSave" data-c="'+id+'">'+ic('check')+'Save</button></div>';return h}
  if(x.k==='ramp'){const end=x.stop>0?Math.min(x.stop,x.t0+(+x.d||0)*DAY):x.t0+(+x.d||0)*DAY;
    h+='<div class="rvFacts"><span><b>'+(x.n|0)+'</b> players over <b>'+(+x.d||0)+'</b> days</span><span>'+esc(rvDate(x.t0))+' to '+esc(rvDate(end))+'</span><span>'+rvMixTxt(c,x.mix)+'</span></div>'+
      '<div class="sub">Once a wave has started, who\'s in it and when they come stay put. Add someone in Rivals, or make another campaign for more.</div>'}
  else{const wk=RVC.segWeekN(x,Math.max(t,x.t0));
    h+='<div class="rvQ rvCampQ"><div class="grow"><b>Each week</b><span class="sub">From now on. Who already joined stays.</span></div><div class="rvStep2"><button class="btn sec" data-act="rvCRate" data-c="'+id+'" data-v="-1" aria-label="Fewer">−</button><b>'+wk+'</b><button class="btn sec" data-act="rvCRate" data-c="'+id+'" data-v="1" aria-label="More">+</button></div></div>'+
      '<div class="rvSub">Their paces, from now on (who already joined keeps theirs)</div><div class="rvGrid">'+Object.entries(T).map(([k,y])=>rvF(esc(y.n),rvIn('eM_'+k,(x.mix||RV_MIX)[k]||0,1,70))).join('')+'</div>'+
      '<div class="facts"><button class="btn sm sec" data-act="rvCMixSave" data-c="'+id+'">'+ic('check')+'Save the mix</button></div>'}
  return h}
// Rules: automated events, each a switch and its numbers in a sentence
const RV_RULES={rec:{n:'Record runs',d:{p:10,n:4,w:10}},big:{n:'Big days',d:{p:8,m:3}},brk:{n:'Breaks',d:{p:10,d0:2,d1:5}}};
function rvCRules(c,t,x){const id=esc(x.id);const ru=x.rules||{};const v=(r,k)=>{const o=ru[r]||{};const D=RV_RULES[r].d;
    if(r==='rec')return k==='p'?(o.p!=null?Math.round(o.p*100):D.p):k==='n'?(o.n||D.n):(o.w!=null?Math.round(o.w*100):D.w);
    if(r==='big')return k==='p'?(o.p!=null?Math.round(o.p*100):D.p):(o.m||D.m);
    return k==='p'?(o.p!=null?Math.round(o.p*100):D.p):k==='d0'?((o.d&&o.d[0])||D.d0):((o.d&&o.d[1])||D.d1)};
  const num=(r,k,w)=>'<input class="inp rvRn" type="number" inputmode="decimal" data-rv="ru_'+r+'_'+k+'" value="'+esc(String(v(r,k)))+'" style="width:'+(w||58)+'px">';
  const card=(r,sent,note)=>{const on=!!(ru[r]&&ru[r].on);return '<div class="rvRule'+(on?' on':'')+'"><div class="rvRuleH"><b>'+RV_RULES[r].n+'</b><button class="rvSw'+(on?' on':'')+'" data-act="rvRuleTog" data-c="'+id+'" data-v="'+r+'" aria-pressed="'+on+'" aria-label="'+RV_RULES[r].n+'"><i></i></button></div>'+
    '<div class="rvRuleS">'+sent+'</div><div class="rvRuleF"><span class="sub">'+note+(on&&ru[r].since?' On since '+esc(rvDate(ru[r].since))+'.':'')+'</span><button class="btn sm sec" data-act="rvRuleSave" data-c="'+id+'" data-v="'+r+'">Save</button></div></div>'};
  return '<div class="sub">Things that happen by themselves, to the players in this campaign. Each counts from when it\'s switched on, so nobody\'s numbers change backwards.</div>'+
    card('rec','Each day, a '+num('rec','p')+'% chance one of them goes on a run and beats up to '+num('rec','n',52)+' records they\'re within '+num('rec','w')+'% of.','Each record goes up by a little (1-4%), never more than '+Math.round((c.rec&&c.rec.cap!=null?c.rec.cap:.08)*100)+'% over the real one. Only someone playing at least a day.')+
    card('big','Each day, each of them has a '+num('big','p')+'% chance of a big day: '+num('big','m',52)+'× their usual play.','On top of their own days and the weekend boost.')+
    card('brk','Each week, each of them has a '+num('brk','p')+'% chance of a break of '+num('brk','d0',52)+' to '+num('brk','d1',52)+' days.','They stay on the boards and don\'t climb, like people do.')}
function rvRuleRead(r,old){const o=Object.assign({},old||{});const g=k=>rvNum('ru_'+r+'_'+k);const cl=(v,lo,hi,d)=>v==null||!isFinite(v)?d:Math.max(lo,Math.min(hi,v));const D=RV_RULES[r].d;
  if(r==='rec'){o.p=cl(g('p'),0,100,o.p!=null?o.p*100:D.p)/100;o.n=Math.round(cl(g('n'),1,20,o.n||D.n));o.w=cl(g('w'),1,50,o.w!=null?o.w*100:D.w)/100}
  else if(r==='big'){o.p=cl(g('p'),0,100,o.p!=null?o.p*100:D.p)/100;o.m=cl(g('m'),1.2,10,o.m||D.m)}
  else{o.p=cl(g('p'),0,100,o.p!=null?o.p*100:D.p)/100;const a=Math.round(cl(g('d0'),1,14,(o.d&&o.d[0])||D.d0)),b=Math.round(cl(g('d1'),1,21,(o.d&&o.d[1])||D.d1));o.d=[Math.min(a,b),Math.max(a,b)]}
  if(o.on==null)o.on=false;return o}
function rvLocal(ts){const d=new Date(ts);const z=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())+'T'+z(d.getHours())+':'+z(d.getMinutes())}
// 1. getting started
function rvSetupHTML(c){const R=S.rv;const s1=!!c.cal,s2=(c.segs||[]).length>0;
  const step=(n,done,title,sub,btn)=>'<div class="rvStep'+(done?' done':'')+'"><span class="rvNum">'+(done?ic('check'):n)+'</span><div class="grow"><b>'+title+'</b><span class="sub">'+sub+'</span></div>'+(done?'':btn)+'</div>';
  return '<div class="card"><h2>Get started</h2><div class="rvSteps">'+
    step(1,s1,'Learn from your real players','So rivals grow like real people do (about a minute).','<button class="btn" data-act="rvCal"'+(R.cal?' disabled':'')+'>'+(R.cal?esc(R.cal):'Learn')+'</button>')+
    step(2,s2,'Start','Makes two campaigns: a launch wave of 20 over 10 days (every pace, Slow to Legendary), then 2 a week. Now, or pick when it begins (say, the day the update goes live).','<div class="rvGoW"><input class="inp rvWhen" type="datetime-local" data-rv="goAt" aria-label="When it begins (empty: now)"><button class="btn" data-act="rvGo"'+(!s1||R.busy?' disabled':'')+'>Start</button></div>')+
    step(3,s1&&s2&&c.on,'They\'re on','Players see them join, one by one.','')+
  '</div></div>'}
// 3. quick settings
const RV_SPEEDS=[['Slower',.6],['Normal',1],['Faster',1.4],['Much faster',2]];
function rvSteady(c){const t=rvNow();return rvCamps(c).filter(x=>x.k==='week'&&!(x.stop>0&&x.stop<=t)).pop()||null}
function rvRateNow(c){const x=rvSteady(c);return x?RVC.segWeekN(x,Math.max(rvNow(),x.t0)):0}
function rvQuickHTML(c){const rate=rvRateNow(c);const sp=RV_SPEEDS.reduce((a,x)=>Math.abs(x[1]-c.sp)<Math.abs(a[1]-c.sp)?x:a);const wk=(c.wd||[]).join()==='1,1,1,1,1,1.5,1.5';
  const row=(title,sub,ctl)=>'<div class="rvQ"><div class="grow"><b>'+title+'</b><span class="sub">'+sub+'</span></div>'+ctl+'</div>';
  return '<div class="card"><h2>Everyone</h2><div class="sub">For every rival in every campaign.</div>'+
    row('How fast they climb','Everyone at once. Nobody loses what they have.','<div class="seg rvChips">'+RV_SPEEDS.map(x=>'<button data-act="rvQSpeed" data-v="'+x[1]+'" aria-pressed="'+(x===sp)+'">'+x[0]+'</button>').join('')+'</div>')+
    row('Busier weekends','They play more on Saturdays and Sundays.','<button class="rvSw'+(wk?' on':'')+'" data-act="rvQWk" aria-pressed="'+wk+'" aria-label="Busier weekends"><i></i></button>')+
    row('Beat old records','A record nobody passes for 2-3 weeks gets beaten by a little.','<button class="rvSw'+(c.rec.on?' on':'')+'" data-act="rvQRec" aria-pressed="'+!!c.rec.on+'" aria-label="Beat old records"><i></i></button>')+
  '</div>'}
// 5. one rival: the card with one-tap controls
const RV_PSP=[['Slower',.5],['Normal',1],['Faster',1.5],['Much faster',2.5]];
function rvSheetHTML(b,t){const c=rvC();const o=(S.rv.cfg.ov||{})[b.id]||{};const e=b.born<=t?RVC.entry(c,c.cal,b,'lb',t):null;const st=rvStatus(b,t);const L=rvLook(b);
  const cat=window.RV_CAT||{th:[],pq:[]};const sel=(k,opts,v)=>'<select class="inp" data-rv="'+k+'">'+opts.map(x=>'<option value="'+esc(x[0])+'"'+(String(v==null?'':v)===x[0]?' selected':'')+'>'+esc(x[1])+'</option>').join('')+'</select>';
  const sp=RV_PSP.reduce((a,x)=>Math.abs(x[1]-(b.sp??1))<Math.abs(a[1]-(b.sp??1))?x:a);const days=Object.entries(b.days||{}).filter(([k])=>k>=RVC.dKey(RVC.dIdx(t))).sort();
  const row=(title,ctl)=>'<div class="rvPR"><span class="rvPL">'+title+'</span><div class="rvPC">'+ctl+'</div></div>';
  let h='<div class="card rvSheet" id="rvEd"><div class="rvSH"><div class="grow"><h2>'+esc(rvName(b))+'</h2><span class="sub"><span class="chip '+st[1]+'">'+esc(st[0])+'</span> '+(e?'Level '+e.lv+' · ':'')+esc((c.tiers[b.tier]||{}).n||'')+'</span></div><button class="ib" data-act="rvEd" data-v="" aria-label="Close">'+ic('x')+'</button></div>';
  h+=row('Pace','<div class="seg rvChips">'+Object.entries(c.tiers).filter(([k,x])=>x.w>0||k===b.tier).map(([k,x])=>'<button data-act="rvPKind" data-v="'+k+'" aria-pressed="'+(b.tier===k)+'">'+esc(x.n)+'</button>').join('')+'</div>');
  h+=row('Speed','<div class="seg rvChips">'+RV_PSP.map(x=>'<button data-act="rvPSpeed" data-v="'+x[1]+'" aria-pressed="'+(x===sp)+'">'+x[0]+'</button>').join('')+'</div>');
  h+=row('Moments','<div class="rvBtns"><button class="btn sm sec" data-act="rvPMoment" data-v="big">'+ic('bolt')+'Big day tomorrow</button><button class="btn sm sec" data-act="rvPMoment" data-v="wkend">Big weekend</button><button class="btn sm sec" data-act="rvPMoment" data-v="off">Day off tomorrow</button></div>'+
    (days.length?'<div class="rvDays">'+days.map(([k,v])=>'<span class="chip soft">'+esc(new Date(k+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}))+' · '+(+v>0?'×'+(+v):'off')+' <button class="rvX" data-act="rvDayRm" data-v="'+esc(k)+'" aria-label="Remove">'+ic('x')+'</button></span>').join('')+'</div>':''));
  h+=row('Name','<div class="rvRowF" style="margin:0"><input class="inp" maxlength="16" data-rv="eN" value="'+esc(o.n||b.dn||'')+'" placeholder="'+esc(rvName(b))+'"><button class="btn sm sec" data-act="rvPName">Save</button></div>');
  h+=row('Theme',sel('pTh',[['','Picked for them'],['-','None']].concat(cat.th.map(x=>[x[0],x[1]])),o.th==null?'':o.th));
  h+=row('Plaque',sel('pPq',[['','Picked for them'],['-','None']].concat(cat.pq.map(x=>[x[0],x[1]])),o.pq==null?'':o.pq));
  if(e)h+='<div class="rvNow">'+fmtBig(e.xp)+' XP · '+fmtBig(e.cr)+' credits · prestige '+(e.pr||0)+' · galaxy $'+fmtBig(e.gv)+' · '+hrs(RVC.mins(c,b,t)*60)+' played</div>';
  h+='<div class="facts">'+(o.pause?'<button class="btn sm sec" data-act="rvResume" data-v="'+b.id+'">'+ic('play')+'Play again</button>':'<button class="btn sm sec" data-act="rvPause" data-v="'+b.id+'">'+ic('pause')+'Pause</button>')+
    '<button class="btn sm danger" data-act="rvDel" data-v="'+b.id+'">'+ic('trash')+'Remove</button><button class="btn sm sec" data-act="rvFull">'+(S.rv.full?'Fewer controls':'All controls')+'</button></div>';
  if(S.rv.full)h+='<div class="rvFull">'+rvEdHTML(b,t).replace(/^<div class="card rvEdC" id="rvEd">/,'<div>')+'</div>';
  return h+'</div>'}
// the list of everyone
function rvPeopleHTML(all,t){const R=S.rv;const c=rvC();const q=nameKey(R.q);let L=all.filter(b=>b.born<=t).sort((a,b)=>b.born-a.born);if(q)L=L.filter(b=>nameKey(rvName(b)).indexOf(q)>=0);
  const soon=all.filter(b=>b.born>t).length;const n=R.showAll?L.length:Math.min(L.length,8);
  return '<div class="card"><div class="ph"><div><h2>Rivals</h2><div class="sub">'+L.length+' on the boards'+(soon?' · '+soon+' joining in the next 2 weeks':'')+'. Tap one to change them.</div></div></div>'+
    (L.length>8||q?'<div class="srch">'+ic('search')+'<input class="inp" data-rv="q" value="'+esc(R.q)+'" placeholder="Find a rival"></div>':'')+
    '<div class="rvList">'+(L.length?L.slice(0,n).map(b=>{const st=rvStatus(b,t);const e=RVC.entry(c,c.cal,b,'lb',t);
      return '<button class="rvLi'+(R.ed===b.id?' on':'')+'" data-act="rvEd" data-v="'+b.id+'"><span class="rvLN">'+esc(rvName(b))+'</span><span class="rvLS">'+(e?'Lv '+e.lv+' · ':'')+esc((c.tiers[b.tier]||{}).n||'')+'</span><span class="chip '+st[1]+'">'+esc(st[0])+'</span></button>'}).join(''):'<div class="empty">Nobody yet.</div>')+'</div>'+
    (L.length>n?'<div class="facts"><button class="btn sm sec" data-act="rvShowAll">Show all '+L.length+'</button></div>':'')+'</div>'}
// everything else
function rvAdvHTML(c,t,all){const R=S.rv;const sec=(k,title,body)=>{const o=!!R.open['a_'+k];return '<div class="rvAdvS"><button class="rvCH" data-act="rvTog" data-v="a_'+k+'" data-o="'+(o?1:0)+'"><span><b>'+title+'</b></span>'+ic('down',o?'rvUp':'')+'</button>'+(o?'<div class="rvCB">'+body+'</div>':'')+'</div>'};
  const cal=c.cal;
  return sec('join','Joining',rvJoinInner(c,t))+sec('kinds','Kinds of players',(cal&&cal.top?'<div class="sub">The #1 real player'+(cal.top.n?', '+esc(cal.top.n)+',':'')+' plays about '+cal.top.mpd+' min a day. Legendary plays like that.</div>':'')+rvTiersHTML(c))+
    sec('bulk','Everyone at once',rvBulkHTML(c,t))+sec('names','Names','<div class="sub">'+rvNamesSub(c,all)+'</div>'+rvNamesHTML(c,all))+sec('more','Records and more',rvMoreHTML(c))+
    sec('cal','Learn from real players','<div class="sub">'+(cal?'Learned from '+cal.n+' players, '+rvWhen(cal.at)+'.'+(cal.mpd?' A real player plays about '+Math.round(cal.mpd)+' min on a day they play.':''):'Not yet.')+' Learn again now and then as your players change.</div><div class="facts"><button class="btn sm sec" data-act="rvCal"'+(R.cal?' disabled':'')+'>'+ic('refresh')+(R.cal?esc(R.cal):'Learn again')+'</button></div>')}
/* ---------- the boards (board/: the game itself) ---------- */
function rvBoardsHTML(){const V=S.rv.vw;const B=[['level','Level'],['week','This week'],['credits','Credits'],['salvage','Salvage'],['world','World Rankings'],['planet','Planet board']];
  let h='<div class="card"><div class="ph"><div><h2>The boards</h2><div class="sub">What players see, drawn by the game. <b class="rvChip">RIVAL</b> marks them here only. Tap a rival to change it.</div></div><button class="btn sm sec" data-act="rvVwLoad">'+ic('refresh')+'Refresh</button></div>';
  h+='<div class="seg rvSeg" role="group">'+B.map(x=>'<button data-act="rvVwB" data-v="'+x[0]+'" aria-pressed="'+(V.b===x[0])+'">'+x[1]+'</button>').join('')+'</div>';
  if(V.b==='salvage')h+='<div class="seg rvSeg" role="group"><button data-act="rvVwK" data-v="sv" aria-pressed="'+(V.k!=='ot')+'">Survival</button><button data-act="rvVwK" data-v="ot" aria-pressed="'+(V.k==='ot')+'">Overtime</button></div>';
  if(V.b==='world')h+='<div class="rvRowF"><select class="inp" data-rv="vwK">'+RV_WR.map(x=>'<option value="'+x[0]+'"'+((V.k||'ot')===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+'</select><label class="rvChkL"><input type="checkbox" data-rv="vwWk"'+(V.wk?' checked':'')+'> This week</label></div>';
  if(V.b==='planet')h+='<div class="rvRowF"><span>Planet</span>'+rvIn('vwG',V.g,1,80,' min="0" max="99"')+'<button class="btn sm sec" data-act="rvVwG">Show</button></div>';
  h+='<div class="rvRowF"><span>Show them as they\'ll be</span><select class="inp" data-rv="vwA">'+[[0,'now'],[1,'tomorrow'],[3,'in 3 days'],[7,'in a week'],[14,'in 2 weeks'],[30,'in a month'],[90,'in 3 months']].map(x=>'<option value="'+x[0]+'"'+((V.ahead||0)===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+'</select></div>';
  h+='<div class="rvVwW" id="rvVwSlot"></div></div>';
  return h}
// the game in a frame, made once and laid over the slot after every redraw (moving a frame would load it again)
function rvHost(){let h=document.getElementById('rvVwHost');if(!h){h=document.createElement('div');h.id='rvVwHost';
    h.innerHTML='<iframe id="rvVw" title="The boards as players see them" src="board/index.html"></iframe><div class="rvVwSt" id="rvVwSt"></div>';document.body.appendChild(h);rvVwSt(S.rv.vw.st||'Starting the game…')}return h}
function rvPlace(){const h=document.getElementById('rvVwHost');const slot=document.getElementById('rvVwSlot');if(!h)return;
  if(!slot||S.tab!=='rivals'){h.style.visibility='hidden';h.style.left='-9999px';return}const r=slot.getBoundingClientRect();
  h.style.visibility='visible';h.style.top=(r.top+window.scrollY)+'px';h.style.left=(r.left+window.scrollX)+'px';h.style.width=r.width+'px';h.style.height=r.height+'px'}
setInterval(rvPlace,250);window.addEventListener('resize',rvPlace);
function rvFrame(){const f=document.getElementById('rvVw');try{return f&&f.contentWindow&&f.contentWindow.__vw?f.contentWindow:null}catch(e){return null}}
function rvVwSt(m){S.rv.vw.st=m;const el=document.getElementById('rvVwSt');if(el)el.textContent=m}
// the real boards, copied into the viewer (with the settings as they are on this page, saved or not)
async function rvVwData(){const t=rvNow(),wk=RVC.weekOf(t);const db={};const V=S.rv.vw;
  const cols=['lb','world','sva','ota','lbw_'+wk,'svw_'+wk,'otw_'+wk,'worldw_'+wk];
  const got=await Promise.all(cols.map(c=>rvReadAll(c).catch(()=>[])));got.forEach((L,i)=>L.forEach(x=>{db[cols[i]+'/'+x.id]=x.data}));
  try{(await rvReadAll('lbm')).forEach(x=>{db['lbm/'+x.id]=x.data})}catch(e){}
  for(const g of Object.keys(V.planets)){(V.planets[g]||[]).forEach(x=>{db['qsp/'+g+'/best/'+x.id]=x.data})}
  db['config/pop']=RVC.pack(Object.assign(JSON.parse(JSON.stringify(S.rv.cfg)),{on:true}));return db}
let rvVwBusy=false;
async function rvVwLoad(){const W=rvFrame();if(!W||!W.__vw.ready()||rvVwBusy)return;rvVwBusy=true;rvVwSt('Reading the boards…');
  try{const V=S.rv.vw;if(V.b==='planet'&&!V.planets[V.g])V.planets[V.g]=await DB.query('qsp/'+V.g+'/best',{limit:500}).catch(()=>[]);
    const db=await rvVwData();V.db=db;W.__vw.ahead(V.ahead||0);await W.__vw.fill(db);V.at=rvNow();rvVwShow();rvVwSt('')}catch(e){rvVwSt('Couldn\'t read the boards: '+fsErr(e))}finally{rvVwBusy=false}}
function rvVwShow(){const W=rvFrame();if(!W)return;const V=S.rv.vw;try{W.__vw.board(V.b==='planet'?'planet':V.b,{k:V.k,wk:V.wk,g:V.g})}catch(e){}}
// settings changed here: the viewer shows them at once (same boards, new settings)
function rvVwPush(){const W=rvFrame();const V=S.rv.vw;if(!W||!V.db)return;V.db['config/pop']=RVC.pack(Object.assign(JSON.parse(JSON.stringify(S.rv.cfg)),{on:true}));W.__vw.fill(V.db).then(rvVwShow).catch(()=>{})}
window.__rvViewerReady=()=>{rvVwLoad()};
window.__rvPick=(uid,bot)=>{if(!bot){toast('A real player');return}S.rv.ed=uid;render();const el=document.getElementById('rvEd');if(el)try{el.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}};

/* ---------- one rival ---------- */
function rvEdHTML(b,t){const c=rvC();const o=(S.rv.cfg.ov||{})[b.id]||{};const L=rvLook(b);const e=b.born<=t?RVC.entry(c,c.cal,b,'lb',t):null;const st=rvStatus(b,t);const M=RVC.mins(c,b,Math.max(t,b.born));
  const cat=window.RV_CAT||{th:[],pq:[]};const thOpt=[['','Picked for them'],['-','None']].concat(cat.th.map(x=>[x[0],x[1]])),pqOpt=[['','Picked for them'],['-','None']].concat(cat.pq.map(x=>[x[0],x[1]]));
  const sel=(k,opts,v)=>'<select class="inp" data-rv="'+k+'">'+opts.map(x=>'<option value="'+esc(x[0])+'"'+(String(v==null?'':v)===x[0]?' selected':'')+'>'+esc(x[1])+'</option>').join('')+'</select>';
  const days=Object.entries(b.days||{}).sort();const hide=o.hide||{};
  let h='<div class="card rvEdC" id="rvEd"><div class="ph"><div><h2>'+esc(rvName(b))+'</h2><div class="sub"><span class="chip '+st[1]+'">'+esc(st[0])+'</span> '+esc((c.tiers[b.tier]||{}).n||b.tier)+' · '+(b.born<=t?'joined '+rvWhen(b.born)+' · ':'joins '+rvWhen(b.born)+' · ')+(function(){const x=(S.rv.cfg.segs||[]).find(y=>y&&RVC.segKey(y)===b.key);return x&&x.name?esc(x.name)+' · ':''})()+hrs(M*60)+' played</div></div><button class="btn sm sec" data-act="rvEd" data-v="">'+ic('x')+'Close</button></div>';
  if(e)h+='<div class="rvNow">Lv <b>'+e.lv+'</b> · <b>'+fmtBig(e.xp)+'</b> XP · <b>'+fmtBig(e.cr)+'</b> credits · prestige <b>'+(e.pr||0)+'</b> · galaxy <b>$'+fmtBig(e.gv)+'</b>'+(L.th?' · theme <b>'+esc(L.th)+'</b>':'')+(L.pq?' · plaque <b>'+esc(L.pq)+'</b>':'')+'</div>';
  h+='<div class="rvSub">Who</div><div class="rvGrid">'+rvF('Name','<input class="inp" maxlength="16" data-rv="eN" value="'+esc(o.n||b.dn||'')+'" placeholder="'+esc(rvName(b))+'">','empty: their callsign')+
    rvF('Kind',sel('eT',Object.entries(c.tiers).map(([k,x])=>[k,x.n]),b.tier))+rvF('Theme',sel('eTh',thOpt,o.th==null?'':o.th))+rvF('Plaque',sel('ePq',pqOpt,o.pq==null?'':o.pq))+'</div>';
  h+='<div class="rvSub">How fast</div><div class="rvGrid">'+rvF('Speed',rvIn('eSp',Math.round((b.sp??1)*100),5,80)+' %','100 normal, 50 half as fast, 200 twice')+rvF('Minutes a day',rvIn('eM',Math.round(b.mpd),1,80),'on a normal day')+
    rvF('Skip a day',rvIn('eS',Math.round(b.skip*100),1,80)+' %')+rvF('Skill',rvIn('eQ',Math.round(b.q*100),1,80),'1 to 99. Changes their numbers right away (up or down)')+'</div>';
  h+='<div class="rvSub">Days of the week <span class="sub">how much of their usual time they play (1 normal, 2 double, 0 off)</span></div>'+
    '<label class="rvChkL"><input type="checkbox" data-rv="eWdOn"'+(o.wdOff?'':' checked')+'> Use these (off: every day the same)</label>'+
    '<div class="rvWd">'+RV_WD.map((d,i)=>'<label><span>'+d+'</span>'+rvIn('eWd'+i,Math.round(((o.wd||b.wd)[i]??1)*100)/100,.1,64)+'</label>').join('')+'</div>'+
    '<div class="facts"><button class="btn sm sec" data-act="rvWdP" data-v="even">Every day the same</button><button class="btn sm sec" data-act="rvWdP" data-v="wkend">Weekends ×2.5</button><button class="btn sm sec" data-act="rvWdP" data-v="wkday">Weekdays only</button><button class="btn sm sec" data-act="rvWdP" data-v="kind">As their kind</button></div>';
  h+='<div class="rvSub">Set days <span class="sub">a day that plays at its own rate, whatever the week says (0: they don\'t play)</span></div>'+
    (days.length?'<div class="tgList">'+days.map(([k,v])=>'<div class="tgItem"><span><b>'+esc(new Date(k+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}))+'</b> · '+(+v>0?'×'+(+v):'off')+'</span><button class="btn sm sec" data-act="rvDayRm" data-v="'+esc(k)+'">'+ic('x')+'Remove</button></div>').join('')+'</div>':'')+
    '<div class="rvRowF"><input class="inp" type="date" data-rv="eDay" value="'+esc(RVC.dKey(RVC.dIdx(t)+1))+'"><span>×</span>'+rvIn('eDayR',2,.1,70)+'<button class="btn sm sec" data-act="rvDayAdd">'+ic('plus')+'Add day</button></div>';
  h+='<div class="rvSub">Boards</div><div class="rvChks">'+RV_FAM.map(([k,n])=>'<label class="rvChkL"><input type="checkbox" data-rv="eH'+k+'"'+(hide[k]?'':' checked')+'> '+n+'</label>').join('')+
    '<label class="rvChkL"><input type="checkbox" data-rv="eRec"'+(o.noRec?'':' checked')+'> Can set records</label></div>';
  h+='<div class="facts"><button class="btn" data-act="rvEdSave" data-v="'+b.id+'">'+ic('check')+'Save</button>'+(o.pause?'<button class="btn sm sec" data-act="rvResume" data-v="'+b.id+'">Play again</button>':'<button class="btn sm sec" data-act="rvPause" data-v="'+b.id+'">Pause (stays on the boards)</button>')+
    '<button class="btn sm danger" data-act="rvDel" data-v="'+b.id+'">'+ic('trash')+'Take off the boards</button></div></div>';
  return h}
function rvListHTML(all,t){const R=S.rv;const q=nameKey(R.q);let L=all.slice().sort((a,b)=>b.born-a.born);if(q)L=L.filter(b=>nameKey(rvName(b)).indexOf(q)>=0);const c=rvC();
  return '<div class="srch">'+ic('search')+'<input class="inp" data-rv="q" value="'+esc(R.q)+'" placeholder="Search names"></div><div class="tgList">'+
    (L.length?L.slice(0,R.show).map(b=>{const st=rvStatus(b,t);const e=b.born<=t?RVC.entry(c,c.cal,b,'lb',t):null;
      return '<button class="tgItem rvRow'+(R.ed===b.id?' on':'')+'" data-act="rvEd" data-v="'+b.id+'"><span class="rvNm">'+esc(rvName(b))+'</span><span class="chip '+st[1]+'">'+esc(st[0])+'</span><span class="sub">'+esc((c.tiers[b.tier]||{}).n||b.tier)+(e?' · Lv '+e.lv:'')+' · '+Math.round(b.mpd*(b.sp??1))+' min a day</span></button>'}).join(''):'<div class="empty">Nobody yet.</div>')+'</div>'+
    (L.length>R.show?'<div class="facts"><button class="btn sm sec" data-act="rvShowMore">Show more ('+(L.length-R.show)+')</button></div>':'')}

/* ---------- joining ---------- */
function rvJoinHTML(c,t){const R=S.rv;let b='<div class="sub">Groups of players are campaigns now: see Campaigns near the top of this page.</div><div class="rvGrid">'+rvF('At most',rvIn('jMax',c.max,10,90),'rivals in all')+'</div><div class="facts"><button class="btn sm sec" data-act="rvMaxSave"'+(R.busy?' disabled':'')+'>'+ic('check')+'Save</button></div>';
  b+='<div class="rvSub">Add one</div><div class="rvRowF"><select class="inp" data-rv="aT">'+Object.entries(c.tiers).map(([k,x])=>'<option value="'+k+'"'+(R.add.tier===k?' selected':'')+'>'+esc(x.n)+'</option>').join('')+'</select><input class="inp" maxlength="16" data-rv="aN" placeholder="Name (empty: made up)"><button class="btn sm sec" data-act="rvAdd">'+ic('plus')+'Joins in the next few hours</button></div>';
  return b}
function rvJoinInner(c,t){return rvJoinHTML(c,t)}
/* ---------- kinds ---------- */
function rvTiersHTML(c){return Object.entries(c.tiers).map(([k,x])=>'<div class="rvTier"><div class="rvGrid">'+rvF('Name','<input class="inp" maxlength="24" data-rv="t_'+k+'_n" value="'+esc(x.n)+'">')+
    rvF('Minutes a day',rvIn('t_'+k+'_m0',x.mpd[0],1,64)+' to '+rvIn('t_'+k+'_m1',x.mpd[1],1,64))+rvF('Skill',rvIn('t_'+k+'_q0',Math.round(x.q[0]*100),1,64)+' to '+rvIn('t_'+k+'_q1',Math.round(x.q[1]*100),1,64),'1 to 99')+
    rvF('Skip a day',rvIn('t_'+k+'_s',Math.round(x.skip*100),1,64)+' %')+rvF('New ones',rvIn('t_'+k+'_w',x.w,1,64),'share of the new ones (0: none)')+'</div>'+
    '<div class="rvWd">'+RV_WD.map((d,i)=>'<label><span>'+d+'</span>'+rvIn('t_'+k+'_d'+i,x.wd[i],.1,60)+'</label>').join('')+'</div></div>').join('')+
  '<div class="facts"><button class="btn" data-act="rvTierSave">'+ic('check')+'Save kinds</button><button class="btn sm sec" data-act="rvTierAdd">'+ic('plus')+'New kind</button></div>'}
/* ---------- everyone at once ---------- */
function rvBulkHTML(c,t){const days=Object.entries(c.days||{}).sort();
  return '<div class="rvGrid">'+rvF('Speed, everyone',rvIn('bSp',Math.round(c.sp*100),5,80)+' %','100 normal, 50 half as fast, 150 faster, 0 everyone stops')+'</div>'+
  '<div class="rvSub">Everyone\'s week <span class="sub">on top of each one\'s own week (1 normal, 2 double, 0 nobody plays)</span></div><div class="rvWd">'+RV_WD.map((d,i)=>'<label><span>'+d+'</span>'+rvIn('bWd'+i,(c.wd||[])[i]??1,.1,64)+'</label>').join('')+'</div>'+
  '<div class="facts"><button class="btn" data-act="rvBulkSave">'+ic('check')+'Save</button></div>'+
  '<div class="rvSub">Days for everyone <span class="sub">a holiday, a big weekend (0: nobody plays)</span></div>'+
  (days.length?'<div class="tgList">'+days.map(([k,v])=>'<div class="tgItem"><span><b>'+esc(new Date(k+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}))+'</b> · '+(+v>0?'×'+(+v):'nobody plays')+'</span><button class="btn sm sec" data-act="rvBDayRm" data-v="'+esc(k)+'">'+ic('x')+'Remove</button></div>').join('')+'</div>':'')+
  '<div class="rvRowF"><input class="inp" type="date" data-rv="bDay" value="'+esc(RVC.dKey(RVC.dIdx(t)+1))+'"><span>×</span>'+rvIn('bDayR',2,.1,70)+'<button class="btn sm sec" data-act="rvBDayAdd">'+ic('plus')+'Add day</button></div>'}
/* ---------- names ---------- */
function rvNamesSub(c,all){const L=RVC.nameList(c);const used=all.filter(b=>b.dn).length;return L.length+' names on the list, '+used+' in use. Nobody gets a name another rival or a real player has.'}
function rvNamesHTML(c,all){const L=(Array.isArray(c.names)&&c.names.length?c.names:RVC.NAMES);
  return '<div class="sub">One name a line. Each new rival takes the next free one (about '+Math.round((c.dnS??.75)*100)+'% pick a name; the rest show a callsign, like real players who never picked one). Everyone already here keeps theirs.</div>'+
  '<textarea class="inp rvNames" data-rv="names" rows="10">'+esc(L.join('\n'))+'</textarea><div class="facts"><button class="btn" data-act="rvNamesSave">'+ic('check')+'Save the list</button>'+(c.names&&c.names.length?'<button class="btn sm sec" data-act="rvNamesReset">Back to the built-in list</button>':'')+'</div>'}
/* ---------- the rest ---------- */
function rvMoreHTML(c){return '<div class="rvSub">Records</div><label class="rvChkL"><input type="checkbox" data-rv="recOn"'+(c.rec.on?' checked':'')+'> When a board\'s top number nobody passes for a while, one of the strongest beats it by a little</label><div class="rvGrid">'+
  rvF('Unbeaten for',rvIn('recD0',c.rec.d[0],1,56)+' to '+rvIn('recD1',c.rec.d[1],1,56),'days')+rvF('Beaten by',rvIn('recB0',Math.round(c.rec.b[0]*1000)/10,.5,56)+' to '+rvIn('recB1',Math.round(c.rec.b[1]*1000)/10,.5,56),'%')+
  rvF('Never more than',rvIn('recCap',Math.round(c.rec.cap*1000)/10,.5,56)+' %','over the real record')+'</div>'+
  '<div class="rvSub">Everyone</div><div class="rvGrid">'+rvF('Day to day',rvIn('mj',Math.round(c.mj*100),1,64)+' %','± around their usual minutes')+rvF('Stop playing',rvIn('churn',Math.round(c.churn*1000)/10,.5,64)+' %','chance a week')+
  rvF('Skill spread',rvIn('spread',c.spread,.1,64),'1 normal, 0 even, 2 wide')+'</div>'+
  '<div class="facts"><button class="btn" data-act="rvMoreSave">'+ic('check')+'Save</button></div>'}

// learn from real players: World Rankings entries + play time from saves (+ the planet boards, names, themes and plaques)
async function rvReadAll(col){const out=[];let after=null;for(let i=0;i<200;i++){const r=await DB.query(col,{byId:true,after,limit:300});out.push(...r);if(r.length<300)break;after=r[r.length-1].id}return out}
async function rvCalibrate(){const R=S.rv;const step=m=>{R.cal=m;soonRender()};
  try{step('Reading the World Rankings…');const W=await rvReadAll('world');
    step('Reading play time…');const U=await rvReadAll('users');const play={};for(const u of U){const g=parseSave(u.data);const p=+(g&&g.stats&&g.stats.playSec)||0;if(p>0)play[u.id]=p}
    let hid={};try{(await DB.query('lbhide',{limit:500})).forEach(x=>{hid[x.id]=1})}catch(e){}
    const rows=[];const th={},pq={};let dn=0;const mp=[];
    for(const x of W){if(hid[x.id])continue;const d=x.data||{};const ps=play[x.id];if(d.dn)dn++;
      const tk=d.th&&!/^(rec|worldchamp)/.test(d.th)?d.th:'-';th[tk]=(th[tk]||0)+1;const pk=d.pq&&!/^rec/.test(d.pq)?d.pq:'-';pq[pk]=(pq[pk]||0)+1;
      if(!(ps>0))continue;const f={};for(const k of RVC.WF){if(k==='sw'||k==='ss')continue;if(d[k]!=null)f[k]=+d[k]||0}if(d.sv){f.sw=Math.floor(d.sv/1e5);f.ss=d.sv%1e5}
      rows.push({uid:x.id,min:ps/60,f});if(d.dy>0)mp.push(ps/60/d.dy)}
    step('Reading the planet boards…');const byU={};rows.forEach(r=>{byU[r.uid]=r});const planets=[];
    for(let g=0;g<100;g+=10){const got=await Promise.all(Array.from({length:10},(_,k)=>DB.query('qsp/'+(g+k)+'/best',{limit:500}).catch(()=>[])));
      got.forEach((L,k)=>{const rs=L.filter(x=>byU[x.id]).map(x=>({min:byU[x.id].min,v:+x.data.v||0,bh:byU[x.id].f.bh||0}));if(rs.length)planets.push({pl:g+k,rows:rs})})}
    step('Reading names…');const taken={};try{(await rvReadAll('names')).forEach(x=>{taken[x.id]=1})}catch(e){}
    if(rows.length<3)throw new Error('Only '+rows.length+' real players have both a World Rankings entry and a save. It needs at least 3.');
    let top=null;for(const x of W.slice().sort((a,b)=>(+(b.data||{}).xp||0)-(+(a.data||{}).xp||0))){const d=x.data||{};if(hid[x.id]||!(play[x.id]>0)||!(d.dy>0))continue;top={n:d.dn||csName(d.c1,d.c2,d.n)||'',mpd:Math.round(play[x.id]/60/d.dy)};break}
    mp.sort((a,b)=>a-b);const cal=RVC.calibrate(rows,{planets,th:Object.entries(th),pq:Object.entries(pq),dnS:W.length?dn/W.length:.75,taken,mpd:mp.length?mp[mp.length>>1]:null,top});
    rvFreeze();R.cfg.cal=cal;const T=R.cfg.tiers=R.cfg.tiers||{};
    if(top&&top.mpd>=20&&top.mpd<=600&&!(T.legendary&&T.legendary.mine)){rvKeep(b=>b.tier==='legendary');T.legendary=Object.assign({},RVC.TIERS.legendary,T.legendary||{},{mpd:[Math.round(top.mpd*.9),Math.round(top.mpd*1.1)]})}
    await rvSave('Learned from '+cal.n+' real players')}
  catch(e){toast(fsErr(e),'err')}finally{R.cal='';soonRender()}}
// write down the names of everyone here (and joining in the next month) so changing the list or the joining never renames them
function rvFreeze(){const c=S.rv.cfg;c.ov=c.ov||{};for(const b of rvBots(rvNow()+30*DAY)){if(!b.dn)continue;const o=c.ov[b.id]||{};if(o.n)continue;c.ov[b.id]=Object.assign({},o,{n:b.dn})}}
// a name nobody has: no other rival, no real player
function rvNameFree(n,except){const k=RVC.nfold(n);const c=rvC();if(c.cal&&c.cal.taken&&c.cal.taken[k])return false;for(const b of rvBots(rvNow()+60*DAY)){if(b.id!==except&&b.dn&&RVC.nfold(b.dn)===k)return false}return true}
function rvId(){const t=rvNow().toString(36);return RVC.uidOf('man|'+t+'|'+Math.random())}
// set a rival's own setting from now on (what they have stays)
async function rvSetOv(id,patch,msg){const c=S.rv.cfg;c.ov=c.ov||{};rvFreeze();rvKeep(b=>b.id===id);c.ov[id]=Object.assign({},c.ov[id]||{},patch);await rvSave(msg)}
function rvNextDay(t,wd){let d=RVC.dIdx(t)+1;for(let i=0;i<8;i++){if(RVC.wdOf(d)===wd)return d;d++}return d}
Object.assign(ACT,{
  rvTab:el=>{const R=S.rv;R.tab=el.dataset.v;R.ed=null;R.full=false;render();try{window.scrollTo(0,0)}catch(e){}},
  rvCOpen:el=>{const R=S.rv;R.camp=el.dataset.c;R.csub='over';R.ed=null;R.cAdd=false;R.cEdit=null;render();try{window.scrollTo(0,0)}catch(e){}},
  rvCBack:()=>{const R=S.rv;R.camp=null;R.ed=null;R.cAdd=false;R.cEdit=null;render()},
  rvCSub:el=>{const R=S.rv;R.csub=el.dataset.v;R.ed=null;R.cAdd=false;render()},
  rvCRename:async el=>{const x=rvSeg(el.dataset.c);if(!x)return;const n=String(rvVal('cpN')||'').trim().slice(0,32);if(!n||n===x.name)return;x.name=n;await rvSave('Renamed: '+n)},
  // Join now: an upcoming rival joins this minute (starting from nothing, like everyone)
  rvJoinNow:async el=>{const c=S.rv.cfg;const id=el.dataset.v;const t=rvNow();const b=rvBots(t+30*DAY).find(y=>y.id===id);if(!b)return;if(b.born<=t){toast('Already on the boards');return}rvFreeze();
    if(b.man){c.man=(c.man||[]).map(m=>m&&m.id===id?Object.assign({},m,{born:t}):m)}else{c.ov=c.ov||{};c.ov[id]=Object.assign({},c.ov[id]||{},{at:t})}
    S.rv.ed=id;await rvSave(rvName(b)+' joined')},
  rvCAddT:()=>{S.rv.cAdd=!S.rv.cAdd;render()},
  rvCAdd:async el=>{const c=S.rv.cfg;const x=rvSeg(el.dataset.c);if(!x)return;const tier=rvVal('caT')||'common';const nm=(rvVal('caN')||'').trim();
    if(nm&&!RVC.okName(nm)){toast('Names: 3 to 16 letters, numbers, spaces, _ . -','err');return}if(nm&&!rvNameFree(nm)){toast('Someone already has that name','err');return}
    const at=rvAtIn('caAt');const born=at||rvNow();rvFreeze();const id=rvId();c.man=(c.man||[]).concat([{id,born,tier,c:RVC.segKey(x)}]);if(nm){c.ov=c.ov||{};c.ov[id]={n:nm}}
    S.rv.add.tier=tier;S.rv.cAdd=false;S.rv.ed=id;await rvSave((nm||'A new rival')+(at?' joins '+rvAtTxt(at):' joined'))},
  // a campaign not started yet: everything can change
  rvCArrSave:async el=>{const x=rvSeg(el.dataset.c);if(!x||x.t0<=rvNow())return;const T=rvC().tiers;const mix={};let n=0;for(const k of Object.keys(T)){const v=Math.max(0,Math.round(rvNum('eM_'+k)??0));if(v>0){mix[k]=v;n+=v}}
    const at=rvAtIn('eAt');if(at)x.t0=at;
    if(x.k==='ramp'){if(!n){toast('Add at least one player','err');return}x.n=n;x.mix=mix;x.d=Math.max(1,Math.min(60,Math.round(rvNum('eD')??x.d??7)))}
    else{const w=Math.max(0,Math.min(200,Math.round(rvNum('eW')??x.n)));if(!w){toast('At least one a week','err');return}x.n=w;delete x.nc;x.g=Math.max(0,Math.min(100,rvNum('eG')??0))/100;x.mix=n?mix:null}
    S.rv.cEdit=null;rvFreeze();await rvSave('Saved: '+(x.name||'campaign'))},
  // a steady one already running: the mix from now on (who already joined keeps their pace)
  rvCMixSave:async el=>{const c=S.rv.cfg;const x=rvSeg(el.dataset.c);if(!x)return;const T=rvC().tiers;const mix={};let n=0;for(const k of Object.keys(T)){const v=Math.max(0,Math.round(rvNum('eM_'+k)??0));if(v>0){mix[k]=v;n+=v}}
    const key=RVC.segKey(x);const t=rvNow();c.ov=c.ov||{};for(const b of rvBots(t))if(b.key===key&&!(c.ov[b.id]&&c.ov[b.id].tier))c.ov[b.id]=Object.assign({},c.ov[b.id]||{},{tier:b.tier});
    rvFreeze();x.mix=n?mix:null;await rvSave((x.name||'Campaign')+': new mix from now on')},
  // rules: on from now (numbers kept first), their numbers saved from now
  rvRuleTog:async el=>{const x=rvSeg(el.dataset.c);const r=el.dataset.v;if(!x||!RV_RULES[r])return;const key=RVC.segKey(x);rvKeep(b=>b.key===key);x.rules=Object.assign({},x.rules||{});
    const o=Object.assign({},rvRuleRead(r,x.rules[r]));o.on=!(x.rules[r]&&x.rules[r].on);o.since=rvNow();x.rules[r]=o;await rvSave(RV_RULES[r].n+(o.on?' on':' off')+' for '+(x.name||'this campaign'))},
  rvRuleSave:async el=>{const x=rvSeg(el.dataset.c);const r=el.dataset.v;if(!x||!RV_RULES[r])return;const key=RVC.segKey(x);rvKeep(b=>b.key===key);x.rules=Object.assign({},x.rules||{});
    const o=rvRuleRead(r,x.rules[r]);o.since=rvNow();x.rules[r]=o;await rvSave(RV_RULES[r].n+' saved')},
  rvCNew:()=>{S.rv.cNew={k:'ramp',name:'Campaign '+(rvCamps(rvC()).length+1),d:7,n:2,g:0,at:'',mix:Object.assign({},RV_MIX)};render()},
  rvCKind:el=>{rvCRead();S.rv.cNew.k=el.dataset.v;render()},
  rvCCancel:()=>{S.rv.cNew=null;render()},
  rvCCreate:async()=>{rvCRead();const d=S.rv.cNew,c=S.rv.cfg;if(!d)return;if(!c.cal){toast('Learn from your real players first','err');return}
    const T=rvC().tiers;const mix={};let n=0;for(const k of Object.keys(T)){const v=d.mix[k]|0;if(v>0){mix[k]=v;n+=v}}
    const at=rvAtIn('cAt');const t0=at||rvNow();const id='c'+rvNow().toString(36);const name=String(d.name||'').trim().slice(0,32);let x;
    if(d.k==='ramp'){if(!n){toast('Add at least one player','err');return}x={id,co:1,name:name||'Wave',k:'ramp',t0,n,d:Math.max(1,Math.min(60,Math.round(+d.d||7))),mix,fresh:1}}
    else{const w=Math.max(0,Math.min(200,Math.round(+d.n||0)));if(!w){toast('At least one a week','err');return}x={id,co:1,name:name||'Steady',k:'week',t0,n:w,g:Math.max(0,Math.min(100,+d.g||0))/100,mix:n?mix:null}}
    rvFreeze();c.segs=(c.segs||[]).concat([x]);c.on=true;S.rv.cNew=null;S.rv.camp=x.id;S.rv.csub='over';await rvSave((at?'Scheduled for '+rvDate(t0)+': ':'Started: ')+x.name)},
  rvCNow:async el=>{const x=rvSeg(el.dataset.c);if(!x||x.t0<=rvNow())return;rvFreeze();x.t0=rvNow();await rvSave('Started: '+(x.name||'campaign'))},
  rvCSpeed:async el=>{const x=rvSeg(el.dataset.c);if(!x)return;const v=+el.dataset.v;if((x.sp==null?1:+x.sp)===v)return;const key=RVC.segKey(x);rvKeep(b=>b.key===key);x.sp=v;
    await rvSave((x.name||'Campaign')+': '+(RV_SPEEDS.find(y=>y[1]===v)||['',''])[0].toLowerCase())},
  rvCRate:async el=>{const x=rvSeg(el.dataset.c);if(!x||x.k!=='week')return;const t=rvNow();const cur=RVC.segWeekN(x,Math.max(t,x.t0));const n=Math.max(0,Math.min(200,cur+(+el.dataset.v)));if(n===cur)return;rvFreeze();
    if(x.t0>t)x.n=n;else x.nc=(x.nc||[]).filter(y=>y&&y[0]<t).concat([[t,n]]).slice(-20);await rvSave((x.name||'Campaign')+': '+n+' a week')},
  rvCPause:async el=>{const x=rvSeg(el.dataset.c);if(!x||x.pause)return;const key=RVC.segKey(x);rvKeep(b=>b.key===key);x.pause=rvNow();await rvSave((x.name||'Campaign')+': paused. They stay on the boards and stop climbing')},
  rvCResume:async el=>{const x=rvSeg(el.dataset.c);if(!x||!x.pause)return;const key=RVC.segKey(x);rvKeep(b=>b.key===key);delete x.pause;await rvSave((x.name||'Campaign')+': playing again')},
  rvCStop:async el=>{const x=rvSeg(el.dataset.c);if(!x)return;if(!await ask({title:'End arrivals for '+(x.name||'this campaign')+'?',body:'Nobody new joins from it. The players already in keep playing.',ok:'End arrivals'}))return;
    rvFreeze();x.stop=rvNow();await rvSave((x.name||'Campaign')+': no more arrivals')},
  rvCRemove:async el=>{const x=rvSeg(el.dataset.c);if(!x)return;const key=RVC.segKey(x);const n=rvBots(rvNow()).filter(b=>b.key===key).length;const sch=x.t0>rvNow();
    if(!await ask({title:(sch?'Delete ':'Remove ')+(x.name||'this campaign')+'?',body:n?n+' of its players leave the boards now. Players may notice them gone; End arrivals is gentler.':'Nobody from it has joined yet.',ok:n?'Remove':'Delete',danger:true}))return;
    rvFreeze();x.del=1;await rvSave((x.name||'Campaign')+(n?' removed':' deleted'))},
  rvMaxSave:async()=>{const c=S.rv.cfg;const mx=Math.max(0,Math.min(2000,Math.round(rvNum('jMax')??400)));if(mx===rvC().max)return;rvFreeze();c.max=mx;await rvSave('At most '+mx+' rivals')},
  rvGo:async()=>{const c=S.rv.cfg;if(!c.cal){toast('Learn from your real players first','err');return}const T=rvC().tiers;const mix={};let n=0;for(const [k,v] of Object.entries(RV_MIX))if(T[k]){mix[k]=v;n+=v}
    const at=rvAtIn('goAt');const t=at||rvNow();const id=rvNow().toString(36);
    c.segs=(c.segs||[]).concat([{id:'c'+id+'a',co:1,name:'Launch wave',k:'ramp',t0:t,n,d:10,mix,fresh:1},{id:'c'+id+'b',co:1,name:'Steady arrivals',k:'week',t0:t+10*DAY,n:2,g:0}]);c.on=true;
    await rvSave(at?'Scheduled for '+rvDate(t)+': '+n+' join over 10 days, then 2 a week':n+' new players join over the next 10 days')},
  rvQRate:async el=>{const c=S.rv.cfg;const x=rvSteady(c);if(x){ACT.rvCRate({dataset:{c:x.id,v:el.dataset.v}});return}const n=Math.max(0,Math.min(200,+el.dataset.v));if(!n)return;const t=rvNow();rvFreeze();
    c.segs=(c.segs||[]).concat([{id:'c'+t.toString(36),co:1,name:'Steady arrivals',k:'week',t0:t,n,g:0}]);await rvSave(n+' new players a week')},
  rvQSpeed:async el=>{const c=S.rv.cfg;const v=+el.dataset.v;if(rvC().sp===v)return;rvKeep();c.sp=v;await rvSave('Everyone: '+(RV_SPEEDS.find(x=>x[1]===v)||['',''])[0].toLowerCase())},
  rvQWk:async()=>{const c=S.rv.cfg;const on=(rvC().wd||[]).join()==='1,1,1,1,1,1.5,1.5';rvKeep();c.wd=on?[1,1,1,1,1,1,1]:[1,1,1,1,1,1.5,1.5];await rvSave(on?'Weekends like any day':'Busier weekends')},
  rvQRec:async()=>{const c=S.rv.cfg;c.rec=Object.assign({},RVC.DEF.rec,c.rec||{});c.rec.on=!c.rec.on;await rvSave(c.rec.on?'They\'ll beat old records':'No more records from rivals')},
  rvPKind:el=>rvSetOv(S.rv.ed,{tier:el.dataset.v},'Pace: '+((rvC().tiers[el.dataset.v]||{}).n||'')),
  rvPSpeed:el=>rvSetOv(S.rv.ed,{sp:+el.dataset.v},'Speed: '+(RV_PSP.find(x=>x[1]===+el.dataset.v)||['',''])[0].toLowerCase()),
  rvPMoment:el=>{const id=S.rv.ed,t=rvNow();const o=(S.rv.cfg.ov||{})[id]||{};const days=Object.assign({},o.days||{});const v=el.dataset.v;let msg='';
    if(v==='big'){days[RVC.dKey(RVC.dIdx(t)+1)]=3;msg='Big day tomorrow'}else if(v==='off'){days[RVC.dKey(RVC.dIdx(t)+1)]=0;msg='Day off tomorrow'}
    else{const sa=rvNextDay(t,5);days[RVC.dKey(sa)]=2.5;days[RVC.dKey(sa+1)]=2.5;msg='Big weekend'}return rvSetOv(id,{days},msg)},
  rvPName:()=>{const id=S.rv.ed;const nm=(rvVal('eN')||'').trim();if(!nm){toast('Type a name','err');return}if(!RVC.okName(nm)){toast('Names: 3 to 16 letters, numbers, spaces, _ . -','err');return}if(!rvNameFree(nm,id)){toast('Someone already has that name','err');return}return rvSetOv(id,{n:nm},'Now called '+nm)},
  rvFull:()=>{S.rv.full=!S.rv.full;render()},
  rvShowAll:()=>{S.rv.showAll=true;render()},
  rvTog:el=>{const k=el.dataset.v;S.rv.open[k]=el.dataset.o!=='1';render()},
  rvOn:async()=>{const c=S.rv.cfg;if(!c.on&&!c.cal){toast('Learn from real players first','err');return}if(!c.on&&!(c.segs||[]).length&&!(c.man||[]).length){toast('Start them joining first','err');return}
    if(c.on&&!await ask({title:'Turn the rivals off?',body:'They disappear from every board in the game within about 10 minutes. Turning them on again brings them back where they are.',ok:'Turn off'}))return;c.on=!c.on;await rvSave(c.on?'On: players see them within about 10 minutes':'Off')},
  rvCal:()=>rvCalibrate(),
  rvVwLoad:()=>{S.rv.vw.planets={};rvVwLoad()},
  rvVwB:el=>{S.rv.vw.b=el.dataset.v;S.rv.vw.k=el.dataset.v==='salvage'?'sv':el.dataset.v==='world'?(S.rv.vw.k&&RV_WR.some(x=>x[0]===S.rv.vw.k)?S.rv.vw.k:'ot'):'';render();if(S.rv.vw.b==='planet')rvVwLoad();else rvVwShow()},
  rvVwK:el=>{S.rv.vw.k=el.dataset.v;render();rvVwShow()},
  rvVwG:()=>{const g=Math.max(0,Math.min(99,Math.round(rvNum('vwG')??3)));S.rv.vw.g=g;rvVwLoad()},
  rvStart:async()=>{const R=S.rv,c=R.cfg;const mix={};let n=0;for(const k of Object.keys(rvC().tiers)){const v=Math.max(0,Math.min(200,Math.round(rvNum('jM_'+k)??0)));if(v){mix[k]=v;n+=v}}
    if(!n){toast('Pick how many of each kind','err');return}const d=Math.max(1,Math.min(60,rvNum('jD')??10)),w=Math.max(0,Math.min(100,rvNum('jR')??2));
    const t=rvNow();c.segs=[{id:'r'+t.toString(36),k:'ramp',t0:t,n,d,mix,fresh:1}];if(w>0)c.segs.push({id:'w'+t.toString(36),k:'week',t0:t+d*DAY,n:w,g:0});await rvSave(n+' join over '+d+' days, then about '+w+' a week')},
  rvRate:async()=>{const c=S.rv.cfg;const w=Math.max(0,Math.min(200,Math.round(rvNum('jR')??0))),g=Math.max(-50,Math.min(100,rvNum('jG')??0))/100,mx=Math.max(0,Math.min(2000,Math.round(rvNum('jMax')??c.max??400)));const t=rvNow();
    rvFreeze();c.segs=(c.segs||[]).concat([{id:'w'+t.toString(36),k:'week',t0:t,n:w,g}]);c.max=mx;await rvSave(w?w+' new a week from now on'+(g?', '+(g>0?'+':'')+Math.round(g*100)+'% each week':''):'No more new ones')},
  rvMore:async()=>{const c=S.rv.cfg;const t=rvNow();rvFreeze();const segs=(c.segs||[]).slice().sort((a,b)=>a.t0-b.t0);const last=segs[segs.length-1];c.segs=segs.concat([{id:'r'+t.toString(36),k:'ramp',t0:t,n:10,d:5}]);if(last&&last.k!=='ramp')c.segs.push(Object.assign({},last,{id:last.k[0]+(t+1).toString(36),t0:t+5*DAY}));await rvSave('10 more join over the next 5 days')},
  rvAdd:async()=>{const c=S.rv.cfg;const tier=rvVal('aT')||'common';const nm=(rvVal('aN')||'').trim();if(nm&&!RVC.okName(nm)){toast('Names: 3 to 16 letters, numbers, spaces, _ . -','err');return}if(nm&&!rvNameFree(nm)){toast('Someone already has that name','err');return}rvFreeze();
    const id=rvId();c.man=(c.man||[]).concat([{id,born:rvNow()+(.5+Math.random()*3)*HOUR,tier}]);if(nm){c.ov=c.ov||{};c.ov[id]={n:nm}}S.rv.add.tier=tier;S.rv.ed=id;await rvSave((nm||'A new rival')+' joins in the next few hours')},
  rvTierSave:async()=>{const c=S.rv.cfg;const C=rvC();const T=JSON.parse(JSON.stringify(C.tiers));const ch=[];
    for(const k of Object.keys(T)){const x=T[k];const n=f=>rvNum('t_'+k+'_'+f);const o=JSON.stringify(x);x.n=(rvVal('t_'+k+'_n')||x.n).slice(0,24);
      x.mpd=[n('m0')??x.mpd[0],n('m1')??x.mpd[1]].map(v=>Math.max(0,Math.min(600,v))).sort((a,b)=>a-b);x.q=[n('q0')??x.q[0]*100,n('q1')??x.q[1]*100].map(v=>Math.max(1,Math.min(99,v))/100).sort((a,b)=>a-b);
      x.skip=Math.max(0,Math.min(90,n('s')??x.skip*100))/100;x.w=Math.max(0,n('w')??x.w);x.wd=RV_WD.map((_,i)=>Math.max(0,Math.min(10,n('d'+i)??x.wd[i])));if(JSON.stringify(x)!==o){x.mine=1;ch.push(k)}}
    if(!ch.length){toast('No changes');return}rvKeep(b=>ch.includes(b.tier));c.tiers=T;await rvSave('Saved: '+ch.map(k=>T[k].n).join(', '))},
  rvTierAdd:async()=>{const c=S.rv.cfg;const C=rvC();const k='k'+Object.keys(C.tiers).length+rvNow().toString(36).slice(-3);c.tiers=JSON.parse(JSON.stringify(C.tiers));c.tiers[k]={n:'New kind',mpd:[45,60],q:[.3,.7],skip:.18,wd:[1,1,1,1,1,1,1],w:0};S.rv.open.tiers=true;render()},
  rvMoreSave:async()=>{const c=S.rv.cfg;const C=rvC();const n=(k,d)=>{const v=rvNum(k);return v==null?d:v};
    const mj=Math.max(0,Math.min(80,n('mj',C.mj*100)))/100,churn=Math.max(0,Math.min(50,n('churn',C.churn*100)))/100,spread=Math.max(0,Math.min(3,n('spread',C.spread)));
    if(mj!==C.mj)rvKeep();c.mj=mj;c.churn=churn;c.spread=spread;
    c.rec=Object.assign({},C.rec,{on:rvChk('recOn'),d:[n('recD0',C.rec.d[0]),n('recD1',C.rec.d[1])].sort((a,b)=>a-b),b:[n('recB0',C.rec.b[0]*100)/100,n('recB1',C.rec.b[1]*100)/100].sort((a,b)=>a-b),cap:n('recCap',C.rec.cap*100)/100});
    await rvSave('Saved')},
  rvBulkSave:async()=>{const c=S.rv.cfg;const C=rvC();const sp=Math.max(0,Math.min(500,rvNum('bSp')??C.sp*100))/100;const wd=RV_WD.map((_,i)=>Math.max(0,Math.min(10,rvNum('bWd'+i)??1)));
    if(sp===C.sp&&wd.join()===(C.wd||[]).join()){toast('No changes');return}rvKeep();c.sp=sp;c.wd=wd;await rvSave('Everyone: '+Math.round(sp*100)+'% speed')},
  rvBDayAdd:async()=>{const k=rvVal('bDay');const r=rvNum('bDayR');if(!/^\d{4}-\d{2}-\d{2}$/.test(k||'')||r==null||r<0){toast('Pick a day and a rate (0: nobody plays)','err');return}
    const c=S.rv.cfg;rvKeep();c.days=Object.assign({},c.days||{},{[k]:Math.min(10,r)});await rvSave('Everyone, '+k+': '+(r>0?'×'+r:'nobody plays'))},
  rvBDayRm:async el=>{const c=S.rv.cfg;rvKeep();c.days=Object.assign({},c.days||{});delete c.days[el.dataset.v];await rvSave('Removed '+el.dataset.v)},
  rvNamesSave:async()=>{const c=S.rv.cfg;const raw=(rvVal('names')||'').split('\n').map(x=>x.trim()).filter(Boolean);const seen={};const L=[];const bad=[];
    for(const n of raw){const k=RVC.nfold(n);if(!RVC.okName(n)){bad.push(n);continue}if(seen[k])continue;seen[k]=1;L.push(n)}
    if(!L.length){toast('The list is empty','err');return}rvFreeze();c.names=L;await rvSave(L.length+' names'+(bad.length?' ('+bad.length+' left out: 3 to 16 letters, numbers, spaces, _ . -)':''))},
  rvNamesReset:async()=>{const c=S.rv.cfg;rvFreeze();delete c.names;await rvSave('Back to the built-in names')},
  rvEd:el=>{S.rv.ed=el.dataset.v||null;S.rv.full=false;render();if(S.rv.ed){const e=document.getElementById('rvEd');if(e)try{e.scrollIntoView({block:'start'})}catch(x){}}},
  rvShowMore:()=>{S.rv.show+=60;render()},
  rvWdP:el=>{const v=el.dataset.v;const b=rvBots(rvNow()+30*DAY).find(x=>x.id===S.rv.ed);const T=b&&rvC().tiers[b.tier];
    const P={even:[1,1,1,1,1,1,1],wkend:[1,1,1,1,1,2.5,2.5],wkday:[1.2,1.2,1.2,1.2,1.2,0,0],kind:T?T.wd:[1,1,1,1,1,1,1]}[v];
    P.forEach((x,i)=>{const e=document.querySelector('[data-rv="eWd'+i+'"]');if(e)e.value=x});const on=document.querySelector('[data-rv="eWdOn"]');if(on)on.checked=true},
  rvDayAdd:async()=>{const id=S.rv.ed;const k=rvVal('eDay');const r=rvNum('eDayR');if(!id||!/^\d{4}-\d{2}-\d{2}$/.test(k||'')||r==null||r<0){toast('Pick a day and a rate (0: off)','err');return}
    const c=S.rv.cfg;rvKeep(b=>b.id===id);const o=c.ov[id]=Object.assign({},c.ov[id]||{});o.days=Object.assign({},o.days||{},{[k]:Math.min(10,r)});await rvSave(k+': '+(r>0?'×'+r:'off'))},
  rvDayRm:async el=>{const id=S.rv.ed,k=el.dataset.v;const c=S.rv.cfg;rvKeep(b=>b.id===id);const o=c.ov[id]=Object.assign({},c.ov[id]||{});o.days=Object.assign({},o.days||{});delete o.days[k];await rvSave('Removed '+k)},
  rvEdSave:async el=>{const id=el.dataset.v,c=S.rv.cfg;c.ov=c.ov||{};const nm=(rvVal('eN')||'').trim();if(nm&&!RVC.okName(nm)){toast('Names: 3 to 16 letters, numbers, spaces, _ . -','err');return}if(nm&&!rvNameFree(nm,id)){toast('Someone already has that name','err');return}rvFreeze();
    rvKeep(b=>b.id===id);const o=c.ov[id]=Object.assign({},c.ov[id]||{});
    if(nm)o.n=nm;else delete o.n;const tier=rvVal('eT');if(tier)o.tier=tier;const th=rvVal('eTh'),pq=rvVal('ePq');if(th)o.th=th;else delete o.th;if(pq)o.pq=pq;else delete o.pq;
    const sp=rvNum('eSp'),m=rvNum('eM'),sk=rvNum('eS'),q=rvNum('eQ');if(sp!=null)o.sp=Math.max(0,Math.min(1000,sp))/100;if(m!=null)o.mpd=Math.max(0,Math.min(600,m));if(sk!=null)o.skip=Math.max(0,Math.min(95,sk))/100;
    const b0=rvBots(rvNow()+30*DAY).find(x=>x.id===id);if(q!=null&&b0&&Math.round(b0.q*100)!==Math.round(q))o.q=Math.max(1,Math.min(99,q))/100;
    const wd=RV_WD.map((_,i)=>Math.max(0,Math.min(10,rvNum('eWd'+i)??1)));const TW=(rvC().tiers[o.tier||(b0&&b0.tier)]||{}).wd||[];if(wd.join()===TW.join())delete o.wd;else o.wd=wd;if(rvChk('eWdOn'))delete o.wdOff;else o.wdOff=1;
    const hide={};RV_FAM.forEach(([k])=>{if(!rvChk('eH'+k))hide[k]=1});if(Object.keys(hide).length)o.hide=hide;else delete o.hide;if(rvChk('eRec'))delete o.noRec;else o.noRec=1;
    await rvSave('Saved '+(nm||''))},
  rvPause:async el=>{const c=S.rv.cfg;rvKeep(b=>b.id===el.dataset.v);c.ov[el.dataset.v]=Object.assign({},c.ov[el.dataset.v]||{},{pause:rvNow()});await rvSave('Paused: they stay on the boards and stop climbing')},
  rvResume:async el=>{const c=S.rv.cfg;const id=el.dataset.v;rvKeep(b=>b.id===id);const o=Object.assign({},c.ov[id]||{});delete o.pause;c.ov[id]=o;await rvSave('Playing again')},
  rvDel:async el=>{if(!await ask({title:'Take them off the boards?',body:'They disappear from every board. This can\'t be undone from here.',ok:'Take off',danger:true}))return;const c=S.rv.cfg;c.ov=c.ov||{};c.ov[el.dataset.v]=Object.assign({},c.ov[el.dataset.v]||{},{del:1});S.rv.ed=null;await rvSave('Taken off')}});
document.addEventListener('input',e=>{const el=e.target,k=el.dataset&&el.dataset.rv;if(!k)return;if(k==='q'){S.rv.q=el.value;clearTimeout(S.rv.qT);S.rv.qT=setTimeout(()=>{render();const i=document.querySelector('[data-rv="q"]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)}});
document.addEventListener('change',e=>{const el=e.target,k=el.dataset&&el.dataset.rv;if(!k)return;const V=S.rv.vw;
  if(k==='pTh'||k==='pPq'){const id=S.rv.ed;if(!id)return;const c=S.rv.cfg;c.ov=c.ov||{};const o=c.ov[id]=Object.assign({},c.ov[id]||{});const f=k==='pTh'?'th':'pq';if(el.value)o[f]=el.value;else delete o[f];rvSave(k==='pTh'?'Theme saved':'Plaque saved');return}
  if(k==='vwA'){V.ahead=+el.value||0;const W=rvFrame();if(W){W.__vw.ahead(V.ahead);rvVwShow()}}
  else if(k==='vwK'){V.k=el.value;rvVwShow()}else if(k==='vwWk'){V.wk=el.checked;rvVwShow()}else if(k==='aT')S.rv.add.tier=el.value});
// the viewer keeps its boards when the page draws again (it only starts once)
{const r0=render;render=function(){r0.apply(this,arguments);if(S.tab==='rivals'&&document.getElementById('rvVwSlot'))rvHost();rvPlace()}}
(function(){const st=document.createElement('style');st.textContent=`
.bnav{grid-template-columns:repeat(6,minmax(0,1fr))}.bnav button{font-size:10.5px;letter-spacing:0}
.rvTiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}.rvTiles div{padding:10px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid var(--line);min-width:0}
.rvTiles b{display:block;font-size:20px;font-variant-numeric:tabular-nums}.rvTiles span{font-size:12px;color:var(--mu2)}
@media (max-width:560px){.rvTiles{grid-template-columns:repeat(2,minmax(0,1fr))}}
.rvGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px 16px;margin-top:10px}
.rvF{display:flex;flex-direction:column;gap:5px;min-width:0}.rvF>span:first-child{font-weight:700;font-size:13.5px}.rvF small{display:block;font-weight:500;font-size:12px;color:var(--mu2)}
.rvFi{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.rvFi select.inp,.rvFi input.inp:not(.rvN){width:100%}.rvN{min-height:38px;padding:6px 9px}
.rvSub{margin-top:16px;font-size:12px;font-weight:800;color:var(--mu2);text-transform:uppercase;letter-spacing:.06em}.rvSub .sub{text-transform:none;letter-spacing:0;font-weight:500;display:block}
.rvCard{padding:0}.rvCH{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:16px;background:none;border:0;color:inherit;text-align:left;cursor:pointer;font:inherit}
.rvCH h2{font-size:15.5px;font-weight:800}.rvCH .rvUp{transform:rotate(180deg)}.rvCH .sub{display:block}.rvCB{padding:0 16px 16px}
.rvRow{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;width:100%;text-align:left;color:inherit;cursor:pointer;font:inherit}.rvRow.on{border-color:var(--ac)}.rvNm{font-weight:800}.rvRow .sub{flex-basis:100%;margin:0}
.rvWd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-top:8px}.rvWd label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:700;color:var(--mu2);min-width:0}.rvWd .rvN{width:100%!important;padding:6px 4px;text-align:center}
.rvRowF{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px}.rvRowF select.inp{flex:1;min-width:160px}.rvRowF input.inp:not(.rvN){flex:1;min-width:150px}
.rvChkL{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;margin-top:8px}.rvChks{display:flex;flex-wrap:wrap;gap:4px 18px}
.rvStat{display:flex;align-items:center;justify-content:space-between;gap:12px}.rvStatL{display:flex;align-items:center;gap:12px;min-width:0}.rvStatL b{display:block;font-size:16px}
.rvDot{width:12px;height:12px;border-radius:50%;background:var(--mu2);flex:none}.rvDot.on{background:var(--gn);box-shadow:0 0 10px var(--gn)}
.rvSw{position:relative;flex:none;width:56px;height:32px;border-radius:99px;background:rgba(255,255,255,.12);border:1px solid var(--line);cursor:pointer}.rvSw i{position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#cfd6f5;transition:left .15s}
.rvSw.on{background:var(--gn);border-color:var(--gn)}.rvSw.on i{left:27px;background:#04210f}
.rvQ{display:flex;align-items:center;justify-content:space-between;gap:12px 16px;padding:14px 0;border-bottom:1px dashed var(--line);flex-wrap:wrap}.rvQ:last-child{border-bottom:0;padding-bottom:0}.rvQ b{display:block;font-size:14.5px}.rvQ .grow{min-width:180px;flex:1}
.rvTabs{display:flex;width:100%;margin:12px 0}.rvTabs>button{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-left:4px!important;padding-right:4px!important;font-size:13px}
.rvSubT{margin:10px 0 12px}
.rvCampC{display:grid;grid-template-columns:1fr auto;gap:5px 10px;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;border:1px solid var(--line2);border-left:3px solid var(--cs);border-radius:12px;padding:11px 12px;margin-top:10px;background:rgba(255,255,255,.02)}
.rvCampC:hover{background:rgba(255,255,255,.05)}.rvCampC>*{grid-column:1}.rvCampC>.rvChev{grid-column:2;grid-row:1 / span 4;align-self:center;font-size:24px;color:var(--muted)}
.rvBar{display:block;height:6px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden}.rvBar>i{display:block;height:100%;background:var(--cs);border-radius:9px}
.rvCampNx{font-size:12.5px;color:var(--muted)}.rvCampNx b{color:var(--fg)}
.rvCP{border-left:3px solid var(--cs)}.rvCPH{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}
.rvCPT{display:flex;gap:8px;margin-bottom:6px}.rvCPT .inp{flex:1;min-width:0;font-weight:700;font-size:16px}
.rvTL{position:relative;height:34px;margin:14px 6px 4px;border-radius:10px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.02));border:1px solid var(--line2)}
.rvTLnow{position:absolute;top:-4px;bottom:-4px;width:2px;margin-left:-1px;background:#5eead4;box-shadow:0 0 8px #5eead4}
.rvTLd{position:absolute;top:50%;width:13px;height:13px;margin:-6.5px 0 0 -6.5px;border-radius:50%;border:2px solid var(--tc);background:transparent;padding:0;cursor:pointer}
.rvTLd.in{background:var(--tc)}.rvTLd:hover{transform:scale(1.35)}
.rvTLx{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin:0 6px 10px}
.rvStats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}.rvStats>span{display:flex;flex-direction:column;align-items:center;padding:8px 4px;border-radius:12px;background:rgba(8,12,30,.45);border:1px solid var(--line2)}
.rvStats b{font-size:17px}.rvStats small{font-size:11px;color:var(--muted);text-align:center}
.rvNext{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;border:1px solid var(--line2);background:rgba(255,255,255,.03);margin:6px 0}.rvNext .grow{display:flex;flex-direction:column;min-width:0}.rvNext>i{flex:none;width:12px;height:12px;border-radius:50%;border:2px solid var(--tc)}
.rvAddC{margin:4px 0 8px}.rvLi2{display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:10px;border:1px solid var(--line2);margin-top:6px}.rvLi2.on{border-color:#5eead4}
.rvLiB{flex:1;min-width:0;display:grid;grid-template-columns:auto 1fr;gap:0 8px;align-items:center;text-align:left;background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:0}
.rvLiB .rvPace{grid-column:1;grid-row:1 / span 2;width:10px;height:10px;border-radius:50%;background:var(--tc)}.rvLiB .rvL2N{grid-column:2;grid-row:1;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rvLiB .rvL2S{grid-column:2;grid-row:2;font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rvFacts{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:12px;background:rgba(8,12,30,.45);border:1px solid var(--line2);margin-bottom:8px}
.rvRule{border:1px solid var(--line2);border-radius:12px;padding:10px 12px;margin-top:10px;display:flex;flex-direction:column;gap:8px}.rvRule.on{border-color:#5eead4;background:rgba(94,234,212,.05)}
.rvRuleH{display:flex;justify-content:space-between;align-items:center;gap:8px}.rvRuleS{line-height:2.2}.rvRn{display:inline-block;margin:0 2px;padding:4px 6px;height:auto}
.rvRuleF{display:flex;justify-content:space-between;align-items:center;gap:8px}.rvRuleF .sub{flex:1;min-width:0}
@media (max-width:520px){.rvStats{grid-template-columns:repeat(2,1fr)}}
.rvCampsH{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.rvCampsH h2{margin:0 0 2px}
.rvCamp{border:1px solid var(--line2);border-left:3px solid var(--cs);border-radius:12px;padding:10px 12px;margin-top:10px;display:flex;flex-direction:column;gap:6px;background:rgba(255,255,255,.02)}
.rvCampTop{display:flex;justify-content:space-between;align-items:center;gap:8px;min-width:0}.rvCampTop>b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rvCampSt{flex:none;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--cs);border:1px solid var(--cs);border-radius:999px;padding:2px 8px}
.rvCampMix{font-size:12px;color:var(--muted)}.rvCampQ{padding-top:6px;border-top:1px dashed var(--line2)}
.rvCampKeys{display:flex;flex-wrap:wrap;gap:6px}.dangerT{color:#ff8a8a!important}
.rvCForm{border:1px solid var(--line2);border-radius:12px;padding:10px 12px;margin:10px 0 4px;background:rgba(94,234,212,.04)}
.rvWhen{min-width:0;max-width:220px}.rvGoW{display:flex;flex-direction:column;gap:6px;align-items:stretch;max-width:220px}
.rvStep2{display:flex;align-items:center;gap:10px}.rvStep2 .btn{min-width:44px;font-size:20px;padding:6px 0}.rvStep2 b{min-width:28px;text-align:center;font-size:20px;font-variant-numeric:tabular-nums}
.rvChips{display:flex;flex-wrap:wrap}.rvChips button{padding:8px 12px}
.rvSteps{display:flex;flex-direction:column;gap:10px;margin-top:12px}.rvStep{display:flex;align-items:center;gap:12px;padding:12px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid var(--line);flex-wrap:wrap}.rvStep .grow{min-width:170px;flex:1}.rvStep b{display:block}
.rvNum{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:rgba(56,225,198,.14);color:var(--ac);font-weight:800;flex:none}.rvStep.done{opacity:.7}.rvStep.done .rvNum{background:var(--gn);color:#04210f}
.rvSheet{border-color:rgba(255,209,102,.45)}.rvSH{display:flex;align-items:flex-start;gap:10px;margin-bottom:6px}.rvSH h2{font-size:18px}
.rvPR{display:flex;align-items:center;gap:8px 14px;padding:10px 0;border-bottom:1px dashed var(--line);flex-wrap:wrap}.rvPL{width:72px;flex:none;font-weight:700;font-size:13.5px;color:var(--mu)}.rvPC{flex:1;min-width:0}.rvPC select.inp{width:100%}
.rvBtns{display:flex;flex-wrap:wrap;gap:8px}.rvDays{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.rvX{background:none;border:0;color:inherit;cursor:pointer;padding:0 0 0 2px;vertical-align:middle}.rvX .i{width:13px;height:13px}
.rvList{display:flex;flex-direction:column;gap:6px;margin-top:10px}.rvLi{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"n c" "s c";gap:2px 10px;align-items:center;width:100%;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid var(--line);color:inherit;text-align:left;cursor:pointer;font:inherit}
.rvLi.on{border-color:var(--ac)}.rvLN{grid-area:n;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rvLS{grid-area:s;font-size:12.5px;color:var(--mu2)}.rvLi .chip{grid-area:c}
.rvAdvS{border-top:1px dashed var(--line)}.rvAdvS .rvCH{padding:12px 0}.rvAdvS .rvCB{padding:0 0 12px}.rvFull{margin-top:12px;padding-top:6px;border-top:1px dashed var(--line)}
.rvNames{width:100%;min-height:200px;margin-top:10px;font-size:13px;line-height:1.5}
.rvTier{padding:12px 0;border-bottom:1px dashed var(--line)}.rvNow{margin-top:8px;font-size:13px;color:var(--mu)}
.rvEdC{border-color:rgba(255,209,102,.4)}.rvChip{display:inline-block;padding:0 6px;border-radius:6px;background:#ffd166;color:#1a1300;font-size:10px;font-weight:900;letter-spacing:.06em}
.rvSeg{margin-top:10px}.rvVwW{margin:12px auto 0;width:100%;max-width:430px;height:min(780px,80vh)}
#rvVwHost{position:absolute;z-index:5;left:-9999px;top:0}#rvVw{display:block;width:100%;height:100%;border:1px solid var(--line);border-radius:16px;background:#050816}
.rvVwSt{position:absolute;left:50%;top:14px;transform:translateX(-50%);padding:4px 12px;border-radius:99px;background:rgba(5,8,22,.85);font-size:12.5px;color:var(--mu)}.rvVwSt:empty{display:none}
`;document.head.appendChild(st)})();
/* ==== RV CC end ==== */
