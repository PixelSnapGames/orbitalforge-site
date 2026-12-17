/* Orbital Forge: the extra players on the boards (Joe, Dec 7 2026). One copy of this file is in the Command Center
   (rv_core.js) and the same text is in the game (its "pop" module), so both work every number out the same way.
   Everything here is a pure function of the settings (config/pop), what the Command Center learned from real players
   (config/pop.cal), and the time: nothing is stored per player, and nothing is written to the boards themselves.
   - Who: they join over time: a first group spread over a few days, then a steady trickle (segments, never rewritten:
     changing the rate starts a new segment, so everyone already here stays). Each one is made from their id: a name, a
     look (theme, plaque, picked like real players pick them), a skill, how long they play a day, and when.
   - How far: minutes played. Every day they're on (some days they skip, some stop for good) they play about 50-60
     minutes in two sittings, so their numbers move while they're "on". Each number is what real players with that many
     minutes played have (the Command Center measures it: percentiles by minutes played), at their skill.
   - Records: when a board's top real number hasn't moved for 2-3 weeks, one of the strongest of them sets a new one, a
     little over it (lbm/{key} remembers when the top last moved and the records they set, so every phone agrees).
   - The Command Center can change any one of them (name, skill, minutes, pause, take off). */
(function(root){
'use strict';
const DAY=864e5,HOUR=36e5,MIN=6e4;
const DEF={on:false,seed:'of',max:400,mj:.2,sp:1,wd:[1,1,1,1,1,1,1],days:{},dnS:.75,churn:.03,hsP:0,hsD:[0,0],spread:1,
  rec:{on:true,d:[14,21],b:[.01,.04],cap:.08},segs:[],ov:{},man:[],tiers:{}};
// kinds of players: minutes a day, skill (where they sit among real players with the same minutes), how often they skip
// a day, the days of the week (Monday first: how much of their usual time they play), and how many of the new ones are this kind
const TIERS={
  slow:{n:'Slow',mpd:[15,25],q:[.15,.4],skip:.3,wd:[1,1,1,1,1,1.2,1.2],w:20},
  common:{n:'Common',mpd:[30,45],q:[.3,.6],skip:.22,wd:[1,1,1,1,1,1.15,1.15],w:30},
  fast:{n:'Fast',mpd:[50,70],q:[.45,.72],skip:.16,wd:[1,1,1,1,1,1.1,1.1],w:20},
  speedy:{n:'Speedy',mpd:[75,100],q:[.58,.82],skip:.12,wd:[1,1,1,1,1,1.1,1.1],w:15},
  ultra:{n:'Ultra fast',mpd:[110,150],q:[.72,.92],skip:.08,wd:[1,1,1,1,1,1.05,1.05],w:10},
  legendary:{n:'Legendary',mpd:[160,220],q:[.94,.985],skip:.04,wd:[1,1,1,1,1,1,1],w:5},
  weekend:{n:'Weekend warrior',mpd:[30,40],q:[.3,.65],skip:.15,wd:[.35,.35,.35,.35,.7,2.6,2.6],w:0}};
// the numbers a world entry carries (and two made from the Survival record: sw wave, ss seconds)
const WF=['xp','cr','gv','pr','mi','as','me','sh','bf','ct','co','re','rv','sm','cf','fg','dy','cl','sw','ss','ot','dd','rb','hu','ha','bh','cb','lv'];
const WW=['xp','ha','rb','fg'];
// records only where "a little over" means something (not days played, not things owned, not the weekly boards)
const NOREC={dy:1,cl:1,lv:1,ss:1,sw:1};
const SMALL={pr:1,dd:1,co:1};
function h32(s){s=String(s);let h=2166136261>>>0;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
  h^=h>>>13;h=Math.imul(h,0x5bd1e995)>>>0;h^=h>>>15;return h>>>0}
function rnd(){return h32(Array.prototype.join.call(arguments,'|'))/4294967296}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function gauss(a,b){return Math.sqrt(-2*Math.log(Math.max(1e-9,a)))*Math.cos(6.283185*b)}
const AB='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
function uidOf(k){let s='';for(let i=0;i<28;i++)s+=AB[h32(k+'#'+i)%62];return s}
function cfgOf(c){if(c&&c.__C)return c;const C=Object.assign({},DEF,c||{});C.rec=Object.assign({},DEF.rec,(c&&c.rec)||{});C.ov=C.ov||{};C.segs=Array.isArray(C.segs)?C.segs:[];C.man=Array.isArray(C.man)?C.man:[];
  const T={};const ct=(c&&c.tiers)||{};for(const k of Object.keys(TIERS).concat(Object.keys(ct)))if(!T[k]&&!(ct[k]&&ct[k].del))T[k]=Object.assign({},TIERS[k]||{n:k,mpd:[45,60],q:[.3,.7],skip:.18,wd:[1,1,1,1,1,1,1],w:0},ct[k]||{});C.tiers=T;
  Object.defineProperty(C,'__C',{value:1});return C}

/* ---------- names ---------- */
// the names list (the Command Center can replace it: cfg.names). Each gets the next one free, in the order they join.
const NAMES=["Kaden22","ZeroGravity","tommyb","Nightowl","lilmoth","Sleepyhead","notkevin","Caffeinated","PotatoKing","Big Mike","Space Cowboy","Lazy Pilot","Nyx","Reno","Juno","ash.k","the_real_dan","mo_bee","MoonPie","GalaxyGus","CometChaser","Vortexx","Zephyr","Hollow","DeadEye","Mav","Kraken","StarDust","Rocketman","spacejunk","Orbit Ollie","lunarlily","marsbar","Pluto","Astro Andy","cosmic.carl","Nebula Nate","jess m","Bryce","hayden.w","Tyler_J","Mason11","Ethan R","Avery","sammie","Kenzie","jojo","Lexi","Gabe","Dylan","CJ Rocks","Big Al","Uncle Bob","MrMiner","Captain Kyle","Sgt Rex","Admiral Pip","The Grinder","Ore Hunter","Iron Will","Ironclad","Stone Cold","Rock Hound","Pebble","Boulder","Crater","Quarry","Drillbit","Pickaxe Pete","Copper Kid","Silver Fox","Platinum","Titanium","Cobalt","Nickel","Zinc","Quartz","Obsidian","Onyx","Garnet","Jasper","Amber","Ruby Rose","Jade","Opal","Topaz","Sapphire","Diamond Dave","Crystal Clear","Gemstone","Glowworm","Firefly","Lightning Bug","Sparky","Blaze","Inferno","Ember","Ashes","Smokey","Frosty","Icicle","Snowball","Blizzard","Hailstorm","Thunder","Stormy","Tornado","Cyclone","Tsunami","Riptide","Undertow","Driftwood","Seaweed","Coral","Pebbles","Sandy","Dune","Mirage","Oasis","Nomad","Wanderer","Drifter","Rover","Trekker","Voyager1","Pathfinder","Scout","Hunter S","Tracker","Seeker","Finder","Keeper","Warden","Sentinel","Guardian","Watchman","Lookout","Outpost","Basecamp","Homebase","Mothership","Starship","Spaceship","Rocket Rae","Jetpack","Hoverboard","Laserbeam","Photon","Proton","Neutron","Electron","Quark","Gluon","Boson","Fermion","Plasma","Fusion","Fission","Reactor","Turbine","Piston","Gearbox","Cogwheel","Sprocket","Widget","Gadget","Gizmo","Doohickey","Thingamajig","Noodle","Dumpling","Pretzel","Waffles","Pancake","Biscuit","Muffin","Cupcake","Brownie","Cookie","Snickerdoodle","Gumdrop","Jellybean","Marshmallow","Toast","Bagel","Nacho","Burrito","Churro","Salsa","Guac","Meatball","Pepperoni","Mozzarella","Cheddar","Gouda","Brie","Feta","Ramen","Sushi","Wasabi","Tofu","Kimchi","Boba","Matcha","Espresso","Latte","Mocha","Frappe","Chai","Cocoa","Sprinkles","Glitter","Confetti","Balloon","Kazoo","Banjo","Ukulele","Tuba","Trombone","Drumroll","Cymbal","Tambourine","Maracas","Harmonica","Accordion","Bagpipes","Vinyl","Cassette","Joystick","Pixel Pat","8bit Ben","Retro Rob","Arcade Amy","Glitchy","Laggy","Buffering","Loading","Respawn","Checkpoint","Level Up","not a noob","ProMax","Tryhard","Sweaty","Casual Cal","AFK Andy","BRB","GG ez","gg wp","nice try","bruh","dawg","homie","buddy","chief","boss","champ","slugger","ace","hotshot","Bandit","Outlaw","Desperado","Gunslinger","Sheriff","Deputy","Marshal","Wrangler","Rodeo","Lasso","Spurs","Saddle","Stallion","Mustang","Bronco","Colt","Pony","Thoroughbred","Clydesdale","Unicorn","Pegasus","Griffin","Phoenix","Dragon","Wyvern","Hydra","Basilisk","Chimera","Minotaur","Cyclops","Centaur","Satyr","Nymph","Pixie","Sprite","Goblin","Gremlin","Troll","Ogre","Yeti","Bigfoot","Sasquatch","Nessie","Chupacabra","Mothman","Jackalope","Wendigo","Banshee","Specter","Phantom","Wraith","Shade","Ghoul","Zombie","Mummy","Vampire","Werewolf","Lord Fluffy","Lady Luck","Sir Lancelot","Queen Bee","Knight","Rook","Pawn","Checkmate","Stalemate","Gambit","Endgame","Castle","Fortress","Citadel","Bastion","Rampart","Bulwark","Barricade","Bunker","Trench","Foxhole","Crowsnest","Lighthouse","Beacon","Signal","Morse","Radar","Sonar","Laser","Phaser","Blaster","Raygun","Buster","Basher","Smasher","Crusher","Breaker","Wrecker","Demolisher","Bulldozer","Excavator","Backhoe","Forklift","Crane","Hoist","Winch","Pulley","Lever","Fulcrum","Wedge","Bolt","Rivet","Hammer","Wrench","Pliers","Chisel","Drill Sergeant","Sawdust","Lumberjack","Timber","Oakley","Maple","Willow","Birch","Aspen","Cedar","Pine","Spruce","Juniper","Sage","Basil","Thyme","Rosemary","Mint","Clover","Ivy","Fern","Moss","Lichen","Mushroom","Truffle","Acorn","Chestnut","Hazel","Walnut","Pecan","Almond","Cashew","Pistachio","Peanut","Butterbean","Sweetpea","Pumpkin","Squash","Zucchini","Turnip","Radish","Parsnip","Broccoli","Carrot Top","Garlic","Ginger","Jalapeno","Habanero","Paprika","Cayenne","Cinnamon","Nutmeg","Vanilla","Caramel","Butterscotch","Toffee","Fudge","Nougat","Truffles","Praline","Bonbon","Lollipop","Gumball","Jawbreaker","Licorice","Taffy","jordan_14","kaylee.b","xavier09","maddie77","itsjustmatt","ryanplays","liam.ok","ellie_v","nate.dog","brookeyy","zachattack","ceejay","beccaboo","jakeyboy","mattyice","davey g","noahsark","ollie.o","emmaaa","gracie_lou","hannahbanana","coopercat","jaxon","Lincoln","bennyboo","sophie.r","aaronm","chloe22","izzy","calebb","lukey","evie.j","ryry","ty.go","mikey_c","joshh","seanny","kev o","andrew.p","nickk","alexis","jayden3","brodie","kai.x","leo.t","milo","finn","oscar","archie","teddy","henry v","jack.m","charlie b","freddie","alfie","harvey","reggie","ronnie","stevo","dazza","gazza","shazza","macca","robbo","johnno","tommo","bennett","whitney","paige.s","tori","molly","daisy","poppy","rosie","lilly.p","amelia","isla","ava j","mia.x","zara","nina","gemma","leah","kayla","jenna","tessa","erin","shannon","kelsey","brianna","destiny","jasmine","tiana","nia","aaliyah","imani","jada","kiara","mariah","xo.nat","carlos v","diego.m","mateo","santi","lucia","camila","valeria","pablo","javi","nico","andres","rafa","luis g","jorge","marco","gianni","enzo","luca","matteo","sven","lars","nils","bjorn","erik","anders","pieter","jens","kofi","kwame","tunde","chidi","emeka","ade","yusuf","omar","zayd","hamza","amir","reza","arjun","rohan","ravi","nikhil","sanjay","priya","anjali","kenji","hiro","yuki","sora","ren","akira","minjun","jiho","seo","wei","jun","mei","lin","hao","duc","linh","thao"];
const NM_A=['Nova','Shadow','Ghost','Blaze','Frost','Viper','Pixel','Rogue','Echo','Drift','Comet','Astro','Zero','Volt','Onyx','Cosmo','Orion','Lunar','Solar','Storm','Raven','Wolf','Hex','Jinx','Nyx','Kai','Zed','Ash','Rex','Ace','Max','Neo','Sky','Ion','Flux','Dash','Bolt','Rift','Vex','Grim','Mav','Kilo','Juno','Atlas','Titan','Ember','Sable','Cyan','Mint','Rook','Fang','Byte','Glitch','Sly','Duke','Ozzy','Taco','Mango','Pickle','Noodle','Biscuit','Waffle','Bean','Moose','Panda','Otter','Koala','Gecko','Yeti','Kraken','Golem','Mantis','Hawk','Lynx','Puma','Cobra','Raptor','Falcon','Crow','Bear','Fox','Tiger','Shark','Orca'];
const NM_B=['Rider','Hunter','Miner','Pilot','Runner','King','Lord','Boss','Master','Slayer','Smith','Walker','Breaker','Maker','Star','Fire','Blade','Storm','Wing','Heart','Born','Fall','Light','Byte','Core','Rock','Haul','Drop','Forge','Zone','Craft','Dust','Moon','Sun','Void','Wave','Jet','Gear','Bit','Bot'];
const NM_F=['jake','tyler','mia','emma','noah','liam','ava','zoe','ethan','mason','lucas','chloe','ella','owen','caleb','ryan','kyle','josh','matt','nick','sam','alex','jordan','taylor','cole','dylan','logan','hunter','gavin','brady','luis','carlos','diego','maria','sofia','andre','marcus','derek','trey','jay','tj','cj','bri','kat','lexi','abby','nate','ben','will','drew','evan','sean','tony','vince','mike','dan','chris','zach','luke','isaac'];
const NM_S=['gaming','plays','yt','x','tv','irl','jr','sr','official','99','69','420','01','07','13','21','23','24','88','777'];
function nfold(n){return String(n||'').toLowerCase().replace(/[ _.-]/g,'')}
function nameList(C){const L=(Array.isArray(C.names)&&C.names.length?C.names:NAMES).filter(okName);const key=C.seed+'|names|'+L.length;
  return L.map((n,i)=>({n,r:rnd(key,i)})).sort((a,b)=>a.r-b.r).map(x=>x.n)}
// who has a name (the rest show their callsign, like real players who never picked one), and which one
function nameAll(C,L){const taken=Object.assign({},(C.cal&&C.cal.taken)||{});for(const k in C.ov){const o=C.ov[k];if(o&&o.n)taken[nfold(o.n)]=1}
  const P=nameList(C);let p=0;
  for(const b of L){const o=C.ov[b.id]||{};if(o.n){b.dn=String(o.n).slice(0,16);continue}if(rnd(b.id,'hasdn')>=(C.dnS??.75)){b.dn='';continue}
    while(p<P.length&&taken[nfold(P[p])])p++;
    if(p<P.length){b.dn=P[p];taken[nfold(P[p])]=1;p++}else{const n=makeName(b.id,taken);b.dn=n;taken[nfold(n)]=1}}}
function okName(n){return n.length>=3&&n.length<=16&&/^[A-Za-z0-9]([A-Za-z0-9 _.-]*[A-Za-z0-9])?$/.test(n)&&!/[ _.-][ _.-]/.test(n)
  &&!/(admin|moderator|pixelsnap|orbitalforge|official|support|staff|developer|dev)/i.test(n.replace(/[ _.-]/g,''))}
function makeName(id,taken){const R=k=>rnd(id,'nm',k);const pick=(L,k)=>L[Math.floor(R(k)*L.length)];
  for(let t=0;t<12;t++){let n;const p=R('p'+t);const num=()=>String(Math.floor(R('d'+t)*(R('dl'+t)<.5?100:2000)));
    if(p<.2)n=pick(NM_A,'a'+t)+pick(NM_B,'b'+t);
    else if(p<.38)n=pick(NM_F,'f'+t)+num();
    else if(p<.52)n=pick(NM_A,'a'+t)+num();
    else if(p<.62)n=pick(NM_F,'f'+t)+'_'+pick(NM_A,'a'+t).toLowerCase();
    else if(p<.7){const f=pick(NM_F,'f'+t);n=f.charAt(0).toUpperCase()+f.slice(1)+pick(NM_S,'s'+t)}
    else if(p<.78)n=pick(NM_A,'a'+t).toLowerCase()+pick(NM_B,'b'+t).toLowerCase();
    else if(p<.85)n='x'+pick(NM_A,'a'+t)+'x';
    else if(p<.92)n=pick(NM_A,'a'+t)+' '+pick(NM_B,'b'+t);
    else{const sy=['ka','ri','zo','vex','lo','mi','ra','ty','qu','an','el','or','is','ux','yn','ar'];let s='';const L=2+Math.floor(R('L'+t)*2);for(let i=0;i<L;i++)s+=sy[Math.floor(R('y'+t+i)*sy.length)];n=s.charAt(0).toUpperCase()+s.slice(1)}
    n=n.slice(0,16);const key=n.toLowerCase().replace(/[ _.-]/g,'');if(okName(n)&&!(taken&&taken[key]))return n}
  return 'Pilot'+Math.floor(rnd(id,'nmx')*9000+1000)}

/* ---------- who's here ---------- */
// the days are New York days (UTC-5): what a "Saturday" or "Dec 12" means in the Command Center
const ET=5*HOUR;
function dIdx(t){return Math.floor((t-ET)/DAY)}
function dStart(d){return d*DAY+ET}
function wdOf(d){return (new Date(d*DAY).getUTCDay()+6)%7}
function dKey(d){return new Date(d*DAY).toISOString().slice(0,10)}
// an hour of their day (New York time) when people play: mostly afternoon and evening
function hourOf(k){for(let t=0;t<16;t++){const h=rnd(k,'h',t)*24;const w=.12+Math.exp(-Math.pow(h-19.5,2)/(2*4.2*4.2));if(rnd(k,'ha',t)<w)return h}return 19}
function tierPick(C,k){const L=Object.entries(C.tiers).filter(([,t])=>(t.w||0)>0);if(!L.length)return Object.keys(C.tiers)[0]||'regular';const s=L.reduce((a,[,t])=>a+t.w,0);let u=rnd(k,'tier')*s;for(const [id,t] of L){u-=t.w;if(u<=0)return id}return L[L.length-1][0]}
// the dice each one is made of (what their tier then turns into minutes, skill and so on)
function mk(C,key,i,born,man,seg){const R=a=>rnd(key,i,a);const id=man&&man.id||uidOf(C.seed+'|'+key+'|'+i);
  const life=C.churn>0?Math.max(1,Math.ceil(Math.log(1-R('l')*.9999)/Math.log(1-Math.min(.9,C.churn)))):1e9;      // weeks they keep playing
  const hs=0;                                                                                     // everyone starts from nothing: level 1, no prestige (Joe, Dec 7)
  const h1=hourOf(id+'a'),h2=h1+3+R('g')*5;
  return {id,key,i,born,man:!!man,tier:man&&man.tier||(seg&&seg.tiers&&seg.tiers[i])||(seg&&seg.mix&&seg.k!=='ramp'?mixPick(seg.mix,id):null)||tierPick(C,id),rm:R('m'),rq:R('q'),rs:R('sk'),life,hs,h1,h2,sal:.55+R('sal')*.4}}
function shape(C,b){const T=C.tiers[b.tier]||C.tiers.common||Object.values(C.tiers)[0];
  b.mpd=T.mpd[0]+b.rm*Math.max(0,T.mpd[1]-T.mpd[0]);b.q=T.q[0]+b.rq*Math.max(0,T.q[1]-T.q[0]);b.skip=clamp(T.skip*(.6+b.rs*.8),0,.9);b.wd=T.wd||[1,1,1,1,1,1,1];b.sp=1;b.days={};b.ck=[]}
function segsOf(C){return C.segs.slice().filter(s=>s&&s.t0>0).sort((a,b)=>a.t0-b.t0)}
// everyone who has joined by `until` (sorted by when), with the Command Center's changes on top
// a group's arrivals end: a campaign (co) when its own arrivals were stopped; an older group when the next older one starts
// (Dec 7: campaigns run side by side; a group from before keeps ending where it did)
function segEnd(S,si){const s=S[si];let end=Infinity;if(!s.co){for(let j=si+1;j<S.length;j++)if(!S[j].co){end=S[j].t0;break}}if(s.stop>0)end=Math.min(end,+s.stop);return end}
function segKey(s){return s.id||('s'+s.t0)}
// a steady campaign's weekly number for the week starting ws: changes made later only reach the weeks after them
function segWeekN(s,ws){let v=Math.max(0,+s.n||0);if(Array.isArray(s.nc))for(const c of s.nc)if(c&&c[0]<=ws)v=Math.max(0,+c[1]||0);return v}
function mixPick(mix,k){const L=Object.entries(mix||{}).filter(([,v])=>(+v||0)>0);if(!L.length)return null;const sum=L.reduce((a,[,v])=>a+(+v),0);let u=rnd(k,'tier')*sum;for(const [id,v] of L){u-=+v;if(u<=0)return id}return L[L.length-1][0]}
function gen(cfg,until){const C=cfgOf(cfg);const S=segsOf(C);const out=[];const SM={};for(const s of S)SM[segKey(s)]=s;
  // (Dec 7: Join now) a rival brought forward joins then instead of at its turn
  const jt=(key,i,t)=>{const o=C.ov[uidOf(C.seed+'|'+key+'|'+i)];return o&&o.at>0&&o.at<t?+o.at:t};
  for(let si=0;si<S.length;si++){const s=S[si];if(s.del)continue;const end=segEnd(S,si);const key=segKey(s);
    if(s.k==='ramp'){const n=Math.max(0,Math.min(1000,s.n|0)),d=Math.max(.05,+s.d||2);
      // the kinds in this group, in a shuffled order (the same on every phone)
      let sg=s;if(s.mix){const L=[];for(const [k,c] of Object.entries(s.mix))for(let j=0;j<(c|0);j++)L.push(k);
        const T=L.map((k,j)=>({k,r:rnd(key,'mx',j)})).sort((a,b)=>a.r-b.r).map(x=>x.k);sg=Object.assign({},s,{tiers:T})}
      for(let i=0;i<n;i++){const t0=s.t0+rnd(key,i,'t')*d*DAY;let t=dStart(dIdx(t0))+hourOf(key+'|'+i)*HOUR;if(t<s.t0)t+=DAY;const tj=jt(key,i,t);if(t<end&&tj<=until)out.push(mk(C,key,i,tj,null,sg))}}
    else if(s.k==='week'){const g=+s.g||0;let i=0;
      for(let w=0;w<520;w++){const ws=s.t0+w*7*DAY;if(ws>=end||ws>until+8*DAY)break;const n=Math.max(0,Math.round(segWeekN(s,ws)*Math.pow(1+g,w)*(.8+.4*rnd(key,'wn',w))));
        for(let j=0;j<n;j++,i++){let t=ws+rnd(key,i,'t')*7*DAY;t=dStart(dIdx(t))+hourOf(key+'|'+i)*HOUR;if(t<ws)t+=DAY;const tj=jt(key,i,t);if(t<end&&tj<=until)out.push(mk(C,key,i,tj,null,s))}}}
    else if(s.k==='flow'){const r=Math.max(0,+s.r||0);if(!r)continue;let t=s.t0;
      for(let i=0;i<20000;i++){t+=-Math.log(1-rnd(key,i,'g')*.999)/r*DAY;if(t>=end||t>until)break;let tt=dStart(dIdx(t))+hourOf(key+'|'+i)*HOUR;if(tt<s.t0)tt+=DAY;
        const tj=jt(key,i,tt);if(tt<end&&tj<=until)out.push(mk(C,key,i,tj,null,s))}}}
  out.sort((a,b)=>a.born-b.born||(a.id<b.id?-1:1));
  const L=out.slice(0,Math.max(0,C.max|0));
  for(const m of C.man)if(m&&m.id&&m.born<=until)L.push(mk(C,m.c||'man',m.id,m.born,m));
  L.sort((a,b)=>a.born-b.born||(a.id<b.id?-1:1));nameAll(C,L);
  const res=[];
  for(const b of L){const o=C.ov[b.id]||{};if(o.del)continue;if(o.tier&&C.tiers[o.tier])b.tier=o.tier;if(!C.tiers[b.tier])b.tier=tierPick(C,b.id);shape(C,b);
    if(o.q!=null)b.q=clamp(+o.q,.01,.99);if(o.mpd!=null)b.mpd=clamp(+o.mpd,0,600);if(o.skip!=null)b.skip=clamp(+o.skip,0,.95);if(Array.isArray(o.wd)&&o.wd.length===7)b.wd=o.wd.map(x=>Math.max(0,+x||0));
    if(o.wdOff)b.wd=[1,1,1,1,1,1,1];if(o.sp!=null)b.sp=Math.max(0,+o.sp);if(o.days&&typeof o.days==='object')b.days=o.days;if(Array.isArray(o.ck))b.ck=o.ck.slice().sort((x,y)=>x[0]-y[0]);
    if(o.pause)b.stop=+o.pause;if(o.life!=null)b.life=+o.life;if(o.n)b.n=String(o.n).slice(0,16);if(o.th!=null)b.th=o.th;if(o.pq!=null)b.pq=o.pq;
    if(o.hide)b.hide=o.hide;if(o.noRec)b.noRec=1;
    const sg=SM[b.key];if(sg){if(sg.sp!=null&&+sg.sp>=0)b.sp*=+sg.sp;if(sg.pause>0&&!(b.stop&&b.stop<sg.pause))b.stop=+sg.pause;if(sg.rules)b.ru=sg.rules}
    b.sig=[b.tier,b.mpd,b.skip,b.sp,b.wd.join(','),JSON.stringify(b.days),b.stop||0,b.life,b.hs,JSON.stringify(b.ru&&{big:b.ru.big,brk:b.ru.brk}||0),C.mj,C.sp,(C.wd||[]).join(','),JSON.stringify(C.days||{})].join('|');res.push(b)}
  return res}

/* ---------- when they play ---------- */
// a day: whether they play, and the two sittings (start, minutes). Their usual minutes, give or take, times that weekday's
// rate, times their speed; a day the Command Center set (days: {"2026-12-12": 2}) plays at that rate whatever (0: not at all)
function dayOf(C,b,d){const d0=dIdx(b.born);if(d<d0)return null;if(b.stop&&dStart(d)>=b.stop)return null;if((d-d0)/7>=b.life)return null;
  const set=b.days&&b.days[dKey(d)];if(set!=null&&!(+set>0))return null;
  if(set==null&&rnd(b.id,'d',d,'sk')<b.skip)return null;
  const all=C.days&&C.days[dKey(d)];if(all!=null&&!(+all>0))return null;
  // a campaign's rules, from the day each was switched on (a day the Command Center set wins): breaks, big days
  let rm=1;const ru=b.ru;if(ru&&set==null){const s0=dStart(d);const K=ru.brk;
    if(K&&K.on&&s0>=(+K.since||0)){const lo=Math.max(1,(K.d&&+K.d[0])||2),hi=Math.max(lo,(K.d&&+K.d[1])||5);
      for(const w of [Math.floor(d/7)-1,Math.floor(d/7)]){if(rnd(b.id,'brk',w)>=(+K.p||0))continue;const st=w*7+Math.floor(rnd(b.id,'brkS',w)*7),L=Math.round(lo+rnd(b.id,'brkL',w)*(hi-lo));if(d>=st&&d<st+L&&dStart(st)>=(+K.since||0))return null}}
    const Bg=ru.big;if(Bg&&Bg.on&&s0>=(+Bg.since||0)&&rnd(b.id,'big',d)<(+Bg.p||0))rm=Math.max(0,Math.min(10,+Bg.m||3))}
  let m=rm*b.mpd*(1+(rnd(b.id,'d',d,'j')*2-1)*C.mj)*(set!=null?+set:(b.wd[wdOf(d)]??1))*(b.sp??1)*(+C.sp>=0?+C.sp:1)*(all!=null?+all:((C.wd&&C.wd[wdOf(d)])??1));m=clamp(m,0,900);if(!(m>=1))return null;
  const f=.3+rnd(b.id,'d',d,'f')*.3;const s0=dStart(d);const a=s0+b.h1*HOUR+(rnd(b.id,'d',d,'o1')*2-1)*45*MIN,c=s0+b.h2*HOUR+(rnd(b.id,'d',d,'o2')*2-1)*60*MIN;
  return [[a,m*f],[c,m*(1-f)]]}
function sesMin(s,b,t){let m=0;for(const [a,len] of s){if(a<b.born)continue;m+=clamp((t-a)/MIN,0,len)}return m}
// minutes played by t (and days played on), on today's settings, from a running total kept per day
const MEMO=new Map();
function memo(C,b){const k=b.id+'|'+b.born+'|'+b.sig;let m=MEMO.get(k);if(!m){m={d0:dIdx(b.born),cm:[0],cd:[0]};MEMO.set(k,m);if(MEMO.size>8000)MEMO.clear()}return m}
// (a sitting can run past midnight: a day's total counts at the end of the next day)
function upTo(C,b,m,d){while(m.d0+m.cm.length-1<d){const dd=m.d0+m.cm.length-1;const s=dayOf(C,b,dd);const n=s?sesMin(s,b,dStart(dd+2)):0;m.cm.push(m.cm[m.cm.length-1]+n);m.cd.push(m.cd[m.cd.length-1]+(n>0?1:0))}}
function raw(C,b,t){if(t<b.born)return [0,0];const m=memo(C,b);const d=dIdx(t);const d1=Math.max(m.d0,d-1);upTo(C,b,m,d1);
  // the days before yesterday are whole; yesterday and today count as far as t
  let M=m.cm[d1-m.d0],D=m.cd[d1-m.d0];for(const dd of [d-1,d]){if(dd<m.d0)continue;const s=dayOf(C,b,dd);const n=s?sesMin(s,b,t):0;M+=n;if(n>0)D++}
  return [b.hs*b.mpd+M,Math.round(b.hs*(1-b.skip))+D]}
// a change in the Command Center keeps what they had: ck = [[when, minutes then, days then], ...]; after the last one they
// go on at today's settings; before it, today's schedule is stretched to land on each checkpoint (never down, no jumps)
function both(C,b,t){if(t<b.born)return [0,0];const ck=b.ck;const r=raw(C,b,t);if(!ck||!ck.length)return r;
  let j=-1;for(let i=0;i<ck.length;i++)if(ck[i][0]<=t)j=i;
  if(j===ck.length-1){const [T,M,D]=ck[j];const rT=raw(C,b,T);return [M+Math.max(0,r[0]-rT[0]),D+Math.max(0,r[1]-rT[1])]}
  const A=j>=0?ck[j]:[b.born,0,0],B=ck[j+1];const ra=raw(C,b,A[0]),rb=raw(C,b,B[0]);
  const u=k=>{const den=rb[k]-ra[k];const x=den>0?(r[k]-ra[k])/den:(t-A[0])/Math.max(1,B[0]-A[0]);return A[k+1]+(B[k+1]-A[k+1])*clamp(x,0,1)};return [u(0),Math.round(u(1))]}
function mins(C,b,t){return both(C,b,t)[0]}
function days(C,b,t){return both(C,b,t)[1]}
function playing(C,b,t){for(const dd of [dIdx(t)-1,dIdx(t)]){const s=dayOf(C,b,dd);if(!s)continue;for(const [a,len] of s)if(a>=b.born&&t>=a&&t<a+len*MIN)return true}return false}
function quit(C,b,t){if(b.stop&&t>=b.stop)return true;return (t-b.born)/(7*DAY)>=b.life}

/* ---------- how far that gets you (what real players with that many minutes have) ---------- */
const PQ=[.1,.25,.5,.75,.9];
function quant(v,q){if(!v)return 0;if(q<=.1)return v[0]*Math.pow(q/.1,1.3);if(q>=.9)return v[4]*(1+(q-.9)*2.5);let k=1;while(PQ[k]<q)k++;const u=(q-PQ[k-1])/(PQ[k]-PQ[k-1]);return v[k-1]+(v[k]-v[k-1])*u}
function cv(cal,f,M,q){const F=cal&&cal.f&&cal.f[f],X=cal&&cal.x;if(!F||!X||!X.length||!(M>0))return 0;
  if(M<=X[0])return quant(F[0],q)*M/X[0];
  let j=0;while(j<X.length&&X[j]<M)j++;
  if(j>=X.length){const n=X.length-1;const b=quant(F[n],q);if(n<1||!(b>0))return b;const a=quant(F[n-1],q);const sl=a>0?Math.log(b/a)/Math.log(X[n]/X[n-1]):1;return b*Math.pow(M/X[n],clamp(sl,0,1.5)*.7)}
  const x0=X[j-1],x1=X[j];const u=(Math.log(M)-Math.log(x0))/(Math.log(x1)-Math.log(x0));const a=quant(F[j-1],q),b=quant(F[j],q);
  if(a>0&&b>0)return Math.exp(Math.log(a)+(Math.log(b)-Math.log(a))*u);return a+(b-a)*u}
// their skill at one thing: their overall skill, give or take (some are better at Salvage, some at the Foundry)
function qk(C,b,f){if(f==='lv'||f==='pr'||f==='gv'||f==='cr')f='xp';if(f==='ss')f='sw';return clamp(b.q+.12*C.spread*gauss(rnd(b.id,f,1),rnd(b.id,f,2)),.02,.985)}
function num(C,cal,b,f,M){const v=cv(cal,f,M,qk(C,b,f));return isFinite(v)&&v>0?v:0}

/* ---------- how they look ---------- */
function pickW(L,r){if(!Array.isArray(L)||!L.length)return '';let s=0;for(const x of L)s+=x[1];let u=r*s;for(const x of L){u-=x[1];if(u<=0)return x[0]}return L[L.length-1][0]}
function look(cfg,cal,b){const C=cfgOf(cfg);const o={};const cs=(root.RVC&&RVC.cs)||[40,40];
  o.c1=Math.floor(rnd(b.id,'c1')*cs[0]);o.c2=Math.floor(rnd(b.id,'c2')*cs[1]);o.n=Math.floor(rnd(b.id,'cn')*100);
  if(b.n)o.dn=b.n;else if(b.dn)o.dn=b.dn;
  const th=b.th!=null?b.th:pickW(cal&&cal.th,rnd(b.id,'th'));if(th&&th!=='-')o.th=th;
  const pq=b.pq!=null?b.pq:pickW(cal&&cal.pq,rnd(b.id,'pq'));if(pq&&pq!=='-')o.pq=pq;
  return o}

/* ---------- a week ---------- */
function weekStart(wk){const m=/^(\d{4})_(\d{2})$/.exec(String(wk||''));if(!m)return 0;const y=+m[1],w=+m[2];const j4=new Date(Date.UTC(y,0,4));return Date.UTC(y,0,4-((j4.getUTCDay()+6)%7))+(w-1)*7*DAY}
function weekOf(t){const d=new Date(t);const day=(d.getUTCDay()+6)%7;const th=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-day+3));const y=th.getUTCFullYear();const w1=new Date(Date.UTC(y,0,4));const w=1+Math.round(((th-w1)/DAY-3+((w1.getUTCDay()+6)%7))/7);return y+'_'+String(w).padStart(2,'0')}

/* ---------- their entry on a board (or null when they're not on it) ---------- */
// col: 'lb' | 'world' | 'sva' | 'ota' | 'lbw_2026_49' | 'svw_…' | 'otw_…' | 'worldw_…' | 'qsp/12/best'
// cap: {key: the real top number} on the all-time boards: without a record they stay under it (each a little under)
function capOf(cap,b,key,v){const c=cap&&cap[key];if(!(c>0)||!(v>0))return v;const lim=Math.floor(c*(.94+.05*rnd(b.id,key,'cap')));return Math.min(v,Math.max(0,lim))}
function famOf(col){return col==='lb'?'lb':/^lbw_/.test(col)?'lbw':/^(svw_|otw_|sva$|ota$)/.test(col)?'sal':/^world/.test(col)?'world':/^qsp/.test(col)?'qsp':''}
function entry(cfg,cal,b,col,t,rec,cap){const C=cfgOf(cfg);if(t<b.born)return null;if(b.hide&&b.hide[famOf(col)])return null;let m=/^(lbw|svw|otw|worldw)_(\d{4}_\d{2})$/.exec(col);let wk=null,w0=0,w1=0;
  if(m){wk=m[2];w0=weekStart(wk);w1=w0+7*DAY;if(t<w0||b.born>=w1)return null;t=Math.min(t,w1-1)}
  const M=mins(C,b,t);if(!(M>0))return null;const N=f=>num(C,cal,b,f,M);const R=k=>rec&&rec[k]||0;
  const xp=Math.max(Math.floor(N('xp')),R('xp'));const L=look(C,cal,b);
  const base=Object.assign({},L,{lv:Math.min(LV_MAX,Math.max(1,Math.floor(N('lv')))),ch:b.q>.78?Math.floor(Math.max(0,(t-b.born)/(7*DAY))*(b.q-.78)*1.6):0,vt:0});
  if(rec&&rec.lv)base.lv=Math.min(LV_MAX,Math.max(base.lv,rec.lv));
  const wkMin=()=>M-mins(C,b,Math.max(b.born,w0));
  const svOf=(u)=>{const sw=Math.floor(N('sw')*u);if(sw<1)return null;const ss=Math.max(1,Math.floor(N('ss')*(.85+.15*u)));return {sw:Math.min(400,sw),ss:Math.min(86400,ss)}};
  if(col==='lb'){const K=(k,v)=>Math.max(capOf(cap,b,k,v),R(k));const pr=K('pr',Math.floor(N('pr')));return Object.assign(base,{xp:K('xp',Math.floor(N('xp'))),cr:K('cr',Math.floor(N('cr'))),pr,gv:Number(Math.max(1,N('gv')).toPrecision(3))})}
  if(m&&m[1]==='lbw'){if(!(wkMin()>0))return null;return Object.assign(base,{wg:Math.floor(N('gv')*(.9+.1*rnd(b.id,wk,'wg')))})}
  if(m&&(m[1]==='svw'||m[1]==='otw')){if(!(wkMin()>0)||rnd(b.id,wk,'sal')>b.sal)return null;const u=.8+.2*rnd(b.id,wk,'u');
    if(m[1]==='svw'){const s=svOf(u);if(!s)return null;return Object.assign(base,s,{sv:s.sw*1e5+s.ss})}
    const ov=Math.floor(N('ot')*u);return ov>=1?Object.assign(base,{ov:Math.min(86400,ov)}):null}
  if(col==='sva'){let s=svOf(1);if(s){const c=capOf(cap,b,'sv',s.sw*1e5+s.ss);if(c<s.sw*1e5+s.ss)s=c>=1e5?{sw:Math.floor(c/1e5),ss:c%1e5}:null}const r=R('sv');if(r&&(!s||r>s.sw*1e5+s.ss))s={sw:Math.floor(r/1e5),ss:r%1e5};if(!s)return null;return Object.assign(base,s,{sv:s.sw*1e5+s.ss})}
  if(col==='ota'){const ov=Math.max(capOf(cap,b,'ot',Math.floor(N('ot'))),R('ot'));return ov>=1?Object.assign(base,{ov:Math.min(86400,ov)}):null}
  if(col==='world'){const e=Object.assign({},base);for(const f of WF){if(f==='lv'||f==='sw'||f==='ss')continue;e[f]=Math.max(capOf(cap,b,f,f==='dy'?days(C,b,t):Math.floor(N(f))),R(f))}
    const s=svOf(1);let sv=s?capOf(cap,b,'sv',s.sw*1e5+s.ss):0;if(R('sv')>sv)sv=R('sv');e.sv=sv;if(e.gv)e.gv=Number(e.gv.toPrecision(3));
    e.cl=Math.max(e.cl,(e.th?1:0)+(e.pq?1:0));e.fo=Math.floor(N('rb')/40);e.fl=e.fo;e.ff=Math.floor(e.fo*.9);for(const k in e)if(e[k]===0&&WF.indexOf(k)>=0&&k!=='pr')delete e[k];return e}
  if(m&&m[1]==='worldw'){if(!(wkMin()>0))return null;const M0=mins(C,b,Math.max(b.born,w0));const e=Object.assign({},base);let any=false;
    for(const f of WW){const v=Math.floor(N(f)-num(C,cal,b,f,M0));if(v>0){e['w'+f]=v;any=true}}return any?e:null}
  m=/^qsp\/(\d{1,3})\/best$/.exec(col);
  if(m){const P=cal&&cal.pl&&cal.pl[m[1]];if(!P||M<P.m||rnd(b.id,'pl',m[1])>P.p)return null;const v=Math.max(capOf(cap,b,'qsp'+m[1],Math.floor(N('bh')*P.f*(.75+.35*rnd(b.id,'pl',m[1],'u')))),R('v'));return v>0?Object.assign(base,{v}):null}
  return null}

/* ---------- records ---------- */
// the key for a board's number (the same number on the all-time boards shares one)
function recKey(col,f){if(/^qsp\/\d+\/best$/.test(col))return 'qsp'+col.split('/')[1];if(col==='sva')return 'sv';if(col==='ota')return 'ot';if(col==='lb'||col==='world')return f;return null}
function recField(key){return /^qsp/.test(key)?'v':key==='sv'?'sv':key==='ot'?'ov':key}
// mem: {v: the top real number, at: since when, r:[{i: id, v, at, lv?, pr?}]}. Returns the record due now (or null).
function recDue(cfg,bots,key,top,mem,t,all){return recRun(cfg,bots,key,top,mem,t,all)||recStag(cfg,bots,key,top,mem,t)}
// (Dec 7, Joe: "have a chance of this specific player beating up to 4 records that they are within 10% of") A campaign's
// Record runs: each day (from when it was switched on) a chance one of its rivals, picked by a fixed draw, goes on a run:
// every record they're within W% of (one wave in Survival, one for prestige and the other small counts) falls to them by
// a little, up to N of them (counted on every board this phone knows). The same on every phone.
function recRun(cfg,bots,key,top,mem,t,all){if(NOREC[key]||!top||!(top.v>0)||!mem||!cfg||!cfg.cal)return null;const C=cfgOf(cfg);const cal=cfg.cal;
  const R=recOk(mem.r);const cur=Math.max(top.v,R.reduce((a,x)=>Math.max(a,x.v||0),0));const cap=C.rec&&C.rec.cap!=null?+C.rec.cap:.08;
  for(const s of segsOf(C)){const ru=s.rules&&s.rules.rec;if(!ru||!ru.on||s.del)continue;const k0=segKey(s);
    const p=Math.max(0,Math.min(1,+ru.p||0)),N=Math.max(1,Math.min(20,(ru.n|0)||4)),Wn=Math.max(0,Math.min(.5,ru.w!=null?+ru.w:.1)),bb=Array.isArray(ru.b)?ru.b:[.01,.04];const since=+ru.since||0;
    const d1=dIdx(t),d0=Math.max(dIdx(Math.max(since,s.t0)),d1-6);
    for(let d=d0;d<=d1;d++){if(rnd(k0,'rc',d)>=p)continue;const te=dStart(d)+(15+rnd(k0,'rch',d)*8)*HOUR;if(te>t||te<since)continue;const eid=k0+':'+d;
      if(R.some(x=>x.e===eid))continue;
      let got=0;if(all)for(const kk in all){const m=all[kk];if(m&&m.r)for(const x of recOk(m.r))if(x.e===eid)got++}if(got>=N)continue;
      const L=bots.filter(x=>x.key===k0&&!x.noRec&&x.born+DAY<=te&&!quit(C,x,te)).sort((a,c)=>a.id<c.id?-1:1);if(!L.length)continue;
      const who=L[Math.floor(rnd(k0,'rcw',d)*L.length)];const v0=natVal(C,cal,who,key,te);
      const near=key==='sv'?Math.floor(v0/1e5)>=Math.floor(top.v/1e5)-1:SMALL[key]?v0>=top.v-1:v0>=top.v*(1-Wn);if(!near)continue;
      const b=bb[0]+rnd(eid,key,'b')*Math.max(0,(bb[1]||bb[0])-bb[0]);let v;
      if(key==='sv'){const w=Math.floor(cur/1e5),s2=cur%1e5;const ns=s2+Math.max(4,Math.round(s2*b));v=ns<100000?w*1e5+ns:(w+1)*1e5+30;if(Math.floor(v/1e5)>Math.floor(top.v/1e5)+1)continue}
      else if(SMALL[key]){v=Math.floor(cur)+1;if(v>top.v+2)continue}else{v=Math.max(Math.floor(cur)+1,Math.ceil(cur*(1+b)));if(v>top.v*(1+cap))continue}
      const o={i:who.id,v,at:te,k:2,e:eid};if(key==='xp'&&top.lv)o.lv=top.lv;if(key==='xp'&&top.pr!=null)o.pr=top.pr;return o}}
  return null}
function recStag(cfg,bots,key,top,mem,t){const C=cfgOf(cfg);const RC=C.rec;if(!RC||!RC.on||NOREC[key]||!top||!(top.v>0)||!mem)return null;
  const R=recOk(mem.r);const best=R.reduce((a,x)=>Math.max(a,x.v||0),0);const cur=Math.max(top.v,best);
  const last=Math.max(mem.at||t,R.reduce((a,x)=>Math.max(a,x.at||0),0));
  const wait=(RC.d[0]+rnd(key,last,'w')*Math.max(0,RC.d[1]-RC.d[0]))*DAY;if(t<last+wait)return null;
  // how much over: a little (a few seconds, one more wave, a percent or two), never past the cap over the real record
  const b=RC.b[0]+rnd(key,last,'b')*Math.max(0,RC.b[1]-RC.b[0]);let v;
  if(key==='sv'){const w=Math.floor(cur/1e5),s=cur%1e5;const ns=s+Math.max(4,Math.round(s*b));v=ns<100000?w*1e5+ns:(w+1)*1e5+30}
  else if(SMALL[key])v=Math.floor(cur)+1;
  else v=Math.max(Math.floor(cur)+1,Math.ceil(cur*(1+b)));
  if(key==='sv'){if(Math.floor(v/1e5)>Math.floor(top.v/1e5)+1)return null}else if(!SMALL[key]&&v>top.v*(1+RC.cap))return null;else if(SMALL[key]&&v>top.v+2)return null;
  // who: one of the strongest still playing (it's the same one on every phone), and only one whose own progress has
  // already brought it close to the record (Joe, Dec 7: "they start from the ground up and only make realistic progress").
  // The first to get there sets it, at the moment it got there (so every phone picks the same one).
  const cal=cfg&&cfg.cal;if(!cal)return null;const at0=last+wait;const cands=[];
  for(const x of bots){if(x.noRec)continue;const lo=Math.max(at0,x.born+3*DAY);if(lo>t)continue;const r=nearAt(C,cal,x,key,top,lo,t);if(r==null||quit(C,x,r))continue;cands.push({x,e:r})}
  if(!cands.length)return null;cands.sort((a,c)=>a.e-c.e||c.x.q-a.x.q||(a.x.id<c.x.id?-1:1));
  const pk=cands[0];const who=pk.x,at=pk.e;const o={i:who.id,v,at,k:2};if(key==='xp'&&top.lv)o.lv=top.lv;if(key==='xp'&&top.pr!=null)o.pr=top.pr;return o}
// a rival's own number for a record (what its play has got it, before any cap or record)
function recCol(key){return /^qsp/.test(key)?'qsp/'+key.slice(3)+'/best':key==='sv'?'sva':key==='ot'?'ota':'world'}
function natVal(C,cal,b,key,t){if(t<b.born||(b.hide&&b.hide[famOf(recCol(key))]))return 0;const M=mins(C,b,t);if(!(M>0))return 0;const N=f=>num(C,cal,b,f,M);
  if(key==='sv')return Math.min(400,Math.floor(N('sw')))*1e5;if(key==='ot')return Math.floor(N('ot'));
  if(/^qsp/.test(key)){const pl=key.slice(3);const P=cal.pl&&cal.pl[pl];if(!P||M<P.m||rnd(b.id,'pl',pl)>P.p)return 0;return Math.floor(N('bh')*P.f*(.75+.35*rnd(b.id,'pl',pl,'u')))}
  return Math.floor(N(key))}
// close to the real record: 96% of it (the same wave in Survival; level with it for prestige and the other small counts)
function nearV(key,v,top){if(key==='sv')return Math.floor(v/1e5)>=Math.floor(top.v/1e5);if(SMALL[key])return v>=top.v;return v>=top.v*.96}
// the first moment in [lo, hi] it's close (its numbers only go up), or null
function nearAt(C,cal,b,key,top,lo,hi){if(!nearV(key,natVal(C,cal,b,key,hi),top))return null;if(nearV(key,natVal(C,cal,b,key,lo),top))return lo;
  let a=lo,z=hi;for(let i=0;i<26&&z-a>MIN;i++){const m=Math.floor((a+z)/2);if(nearV(key,natVal(C,cal,b,key,m),top))z=m;else a=m}return z}
// only records made under that rule (k: 2); any from build 160 (set 3 days after joining) count for nothing
function recOk(r){return Array.isArray(r)?r.filter(x=>x&&x.k===2):[]}
// each one's records, by key: {id: {xp: v, sv: v, qsp12: v, lv, pr}}
function recMap(mems){const out={};for(const key in mems){const m=mems[key];if(!m||!m.r)continue;for(const x of recOk(m.r)){const o=out[x.i]||(out[x.i]={});const f=/^qsp/.test(key)?key:key;o[f]=Math.max(o[f]||0,x.v||0);if(x.lv)o.lv=Math.max(o.lv||0,x.lv);if(x.pr!=null)o.pr=Math.max(o.pr||0,x.pr)}}return out}
// the record numbers a bot carries on one board's entry
function recFor(map,id,col){const m=map&&map[id];if(!m)return null;if(/^qsp\/\d+\/best$/.test(col)){const k='qsp'+col.split('/')[1];return m[k]?{v:m[k]}:null}return m}

/* ---------- what the Command Center learns from real players ---------- */
// rows: [{min: minutes played, f:{xp,cr,...}}], plus planets [{pl, rows:[{min, v, bh}]}], th/pq counts, names
/* (Joe, Dec 17: rivals at "Prestige 2, level 71"; the game stops at level 60.) The level curve can never give more than 60:
   the best rivals (skill up to .985) get up to 1.21x the curve's top fifth, and past the curve's last point it kept
   climbing. capLv trims the stored curve (so games already out there show 60 at most too) and flattens its end. */
const LV_MAX=60,LV_TOP=Math.floor((LV_MAX/(1+(.985-.9)*2.5))*100)/100-.05;
function capLv(cal){const F=cal&&cal.f&&cal.f.lv;if(!Array.isArray(F)||!F.length)return false;let ch=false;
  for(const v of F){if(!Array.isArray(v))continue;for(let k=0;k<v.length;k++){const lim=k>=4?LV_TOP:LV_MAX;if(v[k]>lim){v[k]=lim;ch=true}}}
  const n=F.length-1;if(n>=1&&Array.isArray(F[n])&&Array.isArray(F[n-1])&&F[n].some((x,k)=>x!==F[n-1][k])){F[n-1]=F[n].slice();ch=true}
  return ch}
function calibrate(rows,opt){opt=opt||{};const P=rows.filter(r=>r&&r.min>0);if(P.length<3)return null;
  const ms=P.map(r=>r.min).sort((a,b)=>a-b);const lo=Math.max(5,ms[0]),hi=Math.max(lo*4,ms[ms.length-1]*1.15);const NB=16;const x=[];
  for(let i=0;i<NB;i++)x.push(Math.round(Math.exp(Math.log(lo)+(Math.log(hi)-Math.log(lo))*i/(NB-1))));
  const bw=.55;const f={};
  for(const k of WF){const S=[];for(const c of x){const W=[];for(const r of P){const v=r.f[k];if(v==null||!isFinite(v))continue;const d=(Math.log(r.min)-Math.log(c))/bw;const w=Math.exp(-d*d/2);if(w>1e-4)W.push([v,w])}
      if(!W.length){S.push([0,0,0,0,0]);continue}W.sort((a,b)=>a[0]-b[0]);const tot=W.reduce((a,z)=>a+z[1],0);
      S.push(PQ.map(q=>{let acc=0;for(const [v,w] of W){acc+=w;if(acc>=q*tot)return v}return W[W.length-1][0]}))}
    // never down as minutes go up
    for(let j=1;j<S.length;j++)for(let p=0;p<5;p++)S[j][p]=Math.max(S[j][p],S[j-1][p]);
    for(const s of S)for(let p=1;p<5;p++)s[p]=Math.max(s[p],s[p-1]);
    f[k]=S.map(s=>s.map(v=>v>=100?Math.round(v):Math.round(v*100)/100))}
  const cal={v:1,at:Date.now(),n:P.length,x,f};
  // planets: how a planet's best compares with their best haul anywhere, how far in people are when they get there, how many do
  if(opt.planets){cal.pl={};for(const p of opt.planets){const rs=(p.rows||[]).filter(r=>r.min>0&&r.v>0);if(rs.length<1)continue;
      const fr=rs.filter(r=>r.bh>0).map(r=>r.v/r.bh).sort((a,b)=>a-b);const fac=fr.length?fr[Math.floor(fr.length/2)]:.6;
      const mm=rs.map(r=>r.min).sort((a,b)=>a-b);const m0=mm[Math.floor(mm.length*.2)];const elig=P.filter(r=>r.min>=m0).length||1;
      cal.pl[p.pl]={f:Math.round(clamp(fac,.05,3)*1000)/1000,m:Math.round(m0),p:Math.round(clamp(rs.length/elig,.05,1)*100)/100}}}
  if(opt.top)cal.top=opt.top;
  if(opt.th)cal.th=opt.th;if(opt.pq)cal.pq=opt.pq;if(opt.dnS!=null)cal.dnS=opt.dnS;if(opt.taken)cal.taken=opt.taken;if(opt.mpd)cal.mpd=opt.mpd;
  capLv(cal);return cal}

// config/pop as stored: Firestore takes no lists inside lists (the learned curves, checkpoints) and no undefined, so the
// settings go in as one JSON text (j). unpack() also takes the plain object (the Command Center's board viewer, old docs).
function pack(cfg){return {j:JSON.stringify(cfg||{}),on:!!(cfg&&cfg.on),up:Date.now(),fmt:2}}
function unpack(d){if(!d)return null;if(typeof d.j==='string'){try{const o=JSON.parse(d.j);return o&&typeof o==='object'?o:null}catch(e){return null}}return d}

root.RVC={recRun,recStag,segEnd,segKey,segWeekN,mixPick,recOk,natVal,nearAt,pack,unpack,NAMES,nfold,nameList,famOf,TIERS,dIdx,dStart,wdOf,dKey,capOf,DAY,HOUR,MIN,DEF,WF,WW,h32,rnd,uidOf,cfgOf,gen,mins,days,playing,quit,cv,num,look,entry,weekStart,weekOf,recKey,recField,recDue,recMap,recFor,calibrate,makeName,okName,capLv,LV_MAX,cs:null};
})(typeof window!=='undefined'?window:globalThis);
