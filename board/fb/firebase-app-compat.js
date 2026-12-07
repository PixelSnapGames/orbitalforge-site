/* A stand-in for the Firebase compat SDK (app, auth, firestore) for tests: an in-memory Firestore with the parts the
   game uses (collection/doc paths, where/orderBy/limit/startAfter, get, count, set/merge/update/delete, onSnapshot,
   batch, transactions, serverTimestamp, Timestamp). window.__fdb holds the data: {path: data}. */
(function(){
  if(window.firebase&&window.firebase.__fake)return;
  const DATA=window.__fdb=window.__fdb||{};const LOG=window.__fdbLog=[];
  class Timestamp{constructor(s,n){this.seconds=s;this.nanoseconds=n||0}toMillis(){return this.seconds*1000+Math.floor(this.nanoseconds/1e6)}toDate(){return new Date(this.toMillis())}
    static fromMillis(ms){return new Timestamp(Math.floor(ms/1000),(ms%1000)*1e6)}static now(){return Timestamp.fromMillis(Date.now())}}
  const SERVER={__st:1};
  (function cv(o){for(const k in o){const v=o[k];if(v&&typeof v==='object'){if(v.__ts!=null)o[k]=Timestamp.fromMillis(v.__ts);else cv(v)}}})(DATA);
  function fix(v){if(v===SERVER)return Timestamp.now();if(v&&typeof v==='object'&&!(v instanceof Timestamp)&&!Array.isArray(v)){const o={};for(const k in v)o[k]=fix(v[k]);return o}if(Array.isArray(v))return v.map(fix);return v}
  function clone(v){if(v instanceof Timestamp)return v;if(Array.isArray(v))return v.map(clone);if(v&&typeof v==='object'){const o={};for(const k in v)o[k]=clone(v[k]);return o}return v}
  function docSnap(path){const d=DATA[path];const id=path.split('/').pop();return {id,exists:d!==undefined,ref:new DocRef(path),metadata:{fromCache:false,hasPendingWrites:false},data:()=>d===undefined?undefined:clone(d),get:f=>d&&d[f]}}
  // what Firestore refuses: undefined, lists inside lists, over 1 MiB (thrown at once, as the real SDK does)
  function bad(path,m){const e=new Error(m+' ('+path+')');e.code='invalid-argument';e.name='FirebaseError';(window.__fdbBad=window.__fdbBad||[]).push(path+': '+m);return e}
  function check(path,d){(function walk(v,inArr){if(v===undefined)throw bad(path,'Unsupported field value: undefined');if(v===SERVER||v instanceof Timestamp)return;
      if(Array.isArray(v)){if(inArr)throw bad(path,'Nested arrays are not supported');v.forEach(x=>walk(x,true))}else if(v&&typeof v==='object')Object.keys(v).forEach(k=>walk(v[k],false))})(d,false);
    let n=0;try{n=JSON.stringify(d).length}catch(e){}if(n>1040000)throw bad(path,'Document too big')}
  class DocRef{constructor(p){this.path=p;this.id=p.split('/').pop()}
    get parent(){return new Query(this.path.split('/').slice(0,-1).join('/'),[])}
    collection(s){return new Query(this.path+'/'+s,[])}
    get(){LOG.push(['get',this.path]);return Promise.resolve(docSnap(this.path))}
    set(data,opt){check(this.path,data);const d=fix(data);DATA[this.path]=opt&&opt.merge?Object.assign({},DATA[this.path]||{},d):d;LOG.push(['set',this.path]);return Promise.resolve()}
    update(data){check(this.path,data);if(DATA[this.path]===undefined)return Promise.reject(Object.assign(new Error('not found'),{code:'not-found'}));Object.assign(DATA[this.path],fix(data));return Promise.resolve()}
    delete(){delete DATA[this.path];return Promise.resolve()}
    onSnapshot(a,b){const cb=typeof a==='function'?a:b;setTimeout(()=>{try{cb(docSnap(this.path))}catch(e){}},0);return ()=>{}}
    isEqual(o){return o&&o.path===this.path}}
  function cmp(a,b){if(a instanceof Timestamp)a=a.toMillis();if(b instanceof Timestamp)b=b.toMillis();return a<b?-1:a>b?1:0}
  class Query{constructor(path,ops){this.path=path;this.ops=ops;this.id=path.split('/').pop()}
    doc(id){if(id==null)id='a'+Math.random().toString(36).slice(2,14);return new DocRef(this.path+'/'+id)}
    add(data){const r=this.doc();return r.set(data).then(()=>r)}
    where(f,op,v){return new Query(this.path,this.ops.concat([['w',f,op,v]]))}
    orderBy(f,d){return new Query(this.path,this.ops.concat([['o',f,d||'asc']]))}
    limit(n){return new Query(this.path,this.ops.concat([['l',n]]))}
    limitToLast(n){return new Query(this.path,this.ops.concat([['ll',n]]))}
    startAfter(v){return new Query(this.path,this.ops.concat([['sa',v]]))}
    _rows(){const pre=this.path+'/';const depth=this.path.split('/').length+1;let R=Object.keys(DATA).filter(k=>k.startsWith(pre)&&k.split('/').length===depth).map(k=>({id:k.split('/').pop(),path:k,d:DATA[k]}));
      for(const o of this.ops){if(o[0]!=='w')continue;const [,f,op,v]=o;R=R.filter(r=>{const x=f&&f._doc?r.id:r.d[f];if(x===undefined)return false;const c=cmp(x,v);
          return op==='=='?c===0:op==='!='?c!==0:op==='>'?c>0:op==='>='?c>=0:op==='<'?c<0:op==='<='?c<=0:op==='in'?v.includes(x):op==='array-contains'?Array.isArray(x)&&x.includes(v):true})}
      const ob=this.ops.filter(o=>o[0]==='o');for(const o of ob)R=R.filter(r=>o[1]&&o[1]._doc?true:r.d[o[1]]!==undefined);
      R.sort((a,b)=>{for(const [,f,d] of ob){const x=f&&f._doc?a.id:a.d[f],y=f&&f._doc?b.id:b.d[f];const c=cmp(x,y);if(c)return d==='desc'?-c:c}const c=cmp(a.id,b.id);return ob.length&&ob[ob.length-1][2]==='desc'?-c:c});
      const sa=this.ops.find(o=>o[0]==='sa');if(sa){const f=ob[0]&&ob[0][1];const i=R.findIndex(r=>cmp(f&&f._doc?r.id:r.d[f],sa[1])>(ob[0]&&ob[0][2]==='desc'?-1:0)&&(ob[0]&&ob[0][2]==='desc'?cmp(f&&f._doc?r.id:r.d[f],sa[1])<0:true));if(i>=0)R=R.slice(i);else R=[]}
      const l=this.ops.find(o=>o[0]==='l');if(l)R=R.slice(0,l[1]);const ll=this.ops.find(o=>o[0]==='ll');if(ll)R=R.slice(-ll[1]);return R}
    get(){LOG.push(['query',this.path,JSON.stringify(this.ops)]);const R=this._rows();const docs=R.map(r=>docSnap(r.path));return Promise.resolve({docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false},forEach(fn){docs.forEach(fn)},docChanges:()=>[]})}
    count(){const q=this;return {get(){LOG.push(['count',q.path,JSON.stringify(q.ops)]);const n=q._rows().length;return Promise.resolve({data:()=>({count:n})})}}}
    onSnapshot(a,b){const cb=typeof a==='function'?a:b;this.get().then(s=>{try{cb(s)}catch(e){}});return ()=>{}}}
  const DB={collection:p=>new Query(p,[]),doc:p=>new DocRef(p),enablePersistence:()=>Promise.resolve(),settings(){},
    batch(){const ops=[];return {set(r,d,o){ops.push(()=>r.set(d,o));return this},update(r,d){ops.push(()=>r.update(d));return this},delete(r){ops.push(()=>r.delete());return this},commit(){return Promise.all(ops.map(f=>f()))}}},
    runTransaction(fn){const t={get:r=>r.get(),set(r,d,o){r.set(d,o);return t},update(r,d){r.update(d);return t},delete(r){r.delete();return t}};return Promise.resolve(fn(t))}};
  const firestore=()=>DB;firestore.FieldValue={serverTimestamp:()=>SERVER,increment:n=>n,arrayUnion:(...a)=>a,delete:()=>undefined};firestore.Timestamp=Timestamp;firestore.FieldPath={documentId:()=>({_doc:1})};
  const U=window.__fakeUser||{uid:'Me000000000000000000000000me',email:null,isAnonymous:true,emailVerified:false,providerData:[]};
  U.getIdToken=()=>Promise.resolve('t');U.reload=()=>Promise.resolve();U.delete=()=>Promise.resolve();
  const AUTH={currentUser:U,languageCode:'en',onAuthStateChanged(cb){setTimeout(()=>cb(U),0);return ()=>{}},signInAnonymously:()=>Promise.resolve({user:U}),signOut:()=>Promise.resolve(),
    signInWithEmailAndPassword:()=>Promise.resolve({user:U}),createUserWithEmailAndPassword:()=>Promise.resolve({user:U}),sendPasswordResetEmail:()=>Promise.resolve(),signInWithCredential:()=>Promise.resolve({user:U})};
  const auth=()=>AUTH;auth.GoogleAuthProvider=function(){};auth.GoogleAuthProvider.credential=()=>({});auth.EmailAuthProvider={credential:()=>({})};
  const apps=[];
  window.firebase={__fake:1,apps,initializeApp(c,name){const a={name:name||'[DEFAULT]',options:c,auth,firestore};apps.push(a);return a},auth,firestore,analytics:()=>({logEvent(){}})};
})();
