/* =========================================================
   COMMAND CENTER BOARD VIEWER (board/index.html on the Command Center's site only, never in the app)
   This copy of the game shows the real boards with the rivals added, drawn by the game itself: the same rows, themes,
   plaques and animations, and the same code that adds the rivals. The Command Center copies the boards (and config/pop,
   lbm) in: they live in this page only (an in-memory Firestore, board/fb/). Nothing here writes to the real server.
   - Rivals carry a RIVAL chip (here only). Tapping anyone tells the Command Center (window.parent.__rvPick).
   - The viewer itself is never on a board: it posts nothing, and its own rows are hidden.
   ========================================================= */
window.__ofNoCoach=1;window.__ofNoCelebrate=1;window.__ofNoDmoAsk=1;window.__ofNoAnim=1;window.__ofNoDemo=1;
const VW={ready:false,data:false,want:null};
// never on the boards
Lb.submit=async function(){return true};
try{SvLb.submit=async function(){}}catch(e){}
try{OtLb.submit=async function(){}}catch(e){}
try{wrSend=async function(){}}catch(e){}
try{recPost=async function(){return false}}catch(e){}
try{recSync=async function(){}}catch(e){}
// the rivals, marked
{const r0=lbRow;lbRow=function(x,rank,board,me){let h=r0.apply(this,arguments);try{const u=x&&x.uid;if(u&&window.__pop&&__pop.isBot(u))h=h.replace(/(<span class="lbNmT"[^>]*>)/,'$1<b class="vwBot">RIVAL</b>')}catch(e){}return h}}
A.lbPlayer=function(uid){try{if(window.parent&&window.parent!==window&&window.parent.__rvPick)window.parent.__rvPick(uid,!!(window.__pop&&__pop.isBot(uid)))}catch(e){}};
// the Command Center's copy of the boards: {path: data}; numbers named up/at stay numbers except up (a Timestamp, as Firestore has it)
function vwFill(db){const D=window.__fdb;for(const k of Object.keys(D))delete D[k];
  for(const [k,v] of Object.entries(db||{})){const o=Object.assign({},v);if(typeof o.up==='number')o.up=firebase.firestore.Timestamp.fromMillis(o.up);D[k]=o}
  try{POP.at=0;POP.botsAt=0;POP.ent={};POP.mem={};for(const k in POPR)delete POPR[k];POP.top={}}catch(e){}
  try{Lb.cache={};WRS.top={};WRS.gap={};WRS.w1=null;WRS.w1at=0;QPL.top={};REC.at=0}catch(e){}
  VW.data=true;return __pop.load(true).then(()=>{try{recLoad(true)}catch(e){}try{dirty.modal=true}catch(e){}})}
function vwBoard(b,opt){opt=opt||{};try{closeAll()}catch(e){}
  if(b==='planet'){try{openModal('qsplb',{g:opt.g|0})}catch(e){}return}
  if(b==='salvage'){SLBX.b=opt.k==='ot'?'ot':'sv'}if(b==='world'){WRS.cat=opt.k||'ot';WRS.wk=!!opt.wk}
  Lb.board=b;try{openModal('leaders')}catch(e){}}
// a look ahead: the rivals as they'll be in some days (the real boards as they are now)
let VW_AHEAD=0;popNow=function(){return Date.now()+VW_AHEAD};
function vwAhead(days){VW_AHEAD=Math.max(0,+days||0)*864e5;try{POP.botsAt=0;POP.ent={};Lb.cache={};WRS.top={};WRS.gap={};WRS.w1=null;QPL.top={};dirty.modal=true}catch(e){}}
window.__vw={fill:vwFill,board:vwBoard,ahead:vwAhead,ready:()=>VW.ready};
// set up a player who can see every board (but isn't on them), then wait for the Command Center
function vwSetup(){if(VW.ready)return;if(typeof G==='undefined'||!G||!window.OF_NATIVE||!Cloud.user)return setTimeout(vwSetup,300);
  try{if(typeof A.obMode==='function')A.obMode('explore')}catch(e){}
  try{stgBuild(40)}catch(e){}
  try{const s=Lb.st();s.c1=0;s.c2=0;s.n=0;SALX.open=100;WRS.live=true;LBO.ok=true;LBO.uid=Cloud.user.uid;LBO.at=Date.now()+1e12;QPL.live=true}catch(e){}
  try{closeAll()}catch(e){}VW.ready=true;
  try{window.parent&&window.parent!==window&&window.parent.__rvViewerReady&&window.parent.__rvViewerReady()}catch(e){}}
setTimeout(vwSetup,800);
(function(){const st=document.createElement('style');st.textContent=`
.lbMe,.lbRow.me,.lbRow.lbTap.me{display:none!important}
.vwBot{display:inline-block;margin-right:6px;padding:1px 6px;border-radius:6px;background:#ffd166;color:#1a1300;font:900 9.5px/1.4 system-ui;letter-spacing:.06em;vertical-align:2px;-webkit-text-fill-color:#1a1300;text-shadow:none}
`;document.head.appendChild(st)})();
