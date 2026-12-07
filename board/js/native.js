/* Orbital Forge – native bridge for the Android (Capacitor) build.
   Provides window.OF_NATIVE = { release, auth, store, iap, ads, analytics } to the game.
   - auth/store: Firebase Auth (email/password, Google, anonymous) and Firestore (users/{uid})
   - iap: Google Play Billing through cordova-plugin-purchase (CdvPurchase)
   The game never touches Firebase or billing directly; it only calls this object. */
(function(){
  'use strict';
  var cfg=window.FIREBASE_CONFIG;
  var isCap=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
  var N={release:isCap||!!(cfg&&cfg.release),auth:null,store:null,iap:null,readyPromise:null};
  if(!cfg||!cfg.apiKey||cfg.apiKey.indexOf('PASTE')===0){console.warn('[OF] FIREBASE_CONFIG missing. Edit www/js/firebase-config.js. Falling back to local accounts.');window.OF_NATIVE=undefined;return}

  /* ---- Firebase (compat SDK, loaded from gstatic in the app WebView) ---- */
  function loadScript(src){return new Promise(function(res,rej){var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=function(){rej(new Error('Failed to load '+src))};document.head.appendChild(s)})}
  var FB='fb/';
  N.readyPromise=loadScript(FB+'firebase-app-compat.js').then(function(){return loadScript(FB+'firebase-auth-compat.js')}).then(function(){return loadScript(FB+'firebase-firestore-compat.js')}).then(function(){
    firebase.initializeApp(cfg);
    var auth=firebase.auth();var db=firebase.firestore();
    try{db.enablePersistence({synchronizeTabs:true}).catch(function(){})}catch(e){}
    function toUser(u){if(!u)return null;var g=false;try{g=(u.providerData||[]).some(function(p){return p&&p.providerId==='google.com'})}catch(e){}return{uid:u.uid,email:u.email||null,anonymous:!!u.isAnonymous,verified:!!u.emailVerified||g,google:g}}
    /* Google sign-in: the native account picker comes from @capacitor-firebase/authentication (skipNativeAuth), which hands back an
       ID token; the JS SDK then signs in with it so the rest of the bridge (Firestore rules, currentUser) stays the same. */
    // Capacitor's JS runtime (www/js/capacitor.js, copied from @capacitor/core by the build) adds registerPlugin to the native bridge object.
    function plugin(name){var C=window.Capacitor;if(!C||!C.registerPlugin)throw new Error('Capacitor runtime missing (js/capacitor.js)');if(C.isPluginAvailable&&!C.isPluginAvailable(name))throw new Error(name+' is not in this build');return C.registerPlugin(name)}
    var hasGoogle=false;try{hasGoogle=isCap&&!!window.Capacitor.registerPlugin&&window.Capacitor.isPluginAvailable('FirebaseAuthentication')}catch(e){}
    N.google=hasGoogle; // the game hides the Google button when this is false
    function googleCred(){if(!hasGoogle)return Promise.reject(new Error('Google sign-in is not available in this build'));
      return Promise.resolve().then(function(){return plugin('FirebaseAuthentication').signInWithGoogle({skipNativeAuth:true})}).then(function(r){var c=r&&r.credential;if(!c||!c.idToken)throw new Error('Google sign-in was cancelled');return firebase.auth.GoogleAuthProvider.credential(c.idToken,c.accessToken||null)})}
    // Firebase sends the email itself (Authentication → Templates → Email address verification). Edit that template to make it your welcome email.
    function welcome(u){try{auth.languageCode='en';return u.sendEmailVerification().catch(function(e){console.warn('[OF] verification email failed',e)})}catch(e){return Promise.resolve()}}
    var listeners=[];
    auth.onAuthStateChanged(function(u){var x=toUser(u);listeners.forEach(function(cb){try{cb(x)}catch(e){}})});
    N.auth={
      current:function(){return toUser(auth.currentUser)},
      onChange:function(cb){listeners.push(cb)},
      signUp:function(email,pw){return auth.createUserWithEmailAndPassword(String(email).trim(),pw).then(function(r){welcome(r.user);return toUser(r.user)})},
      signIn:function(email,pw){return auth.signInWithEmailAndPassword(String(email).trim(),pw).then(function(r){return toUser(r.user)})},
      guest:function(){return auth.signInAnonymously().then(function(r){return toUser(r.user)})},
      link:function(email,pw){var cred=firebase.auth.EmailAuthProvider.credential(String(email).trim(),pw);return auth.currentUser.linkWithCredential(cred).then(function(r){welcome(r.user);return toUser(r.user)})},
      google:function(){return googleCred().then(function(cred){return auth.signInWithCredential(cred)}).then(function(r){return toUser(r.user)})},
      // guest → Google: attach the Google account to the guest user; if that Google account already has a player, sign in to it instead (the game then keeps the better galaxy)
      linkGoogle:function(){var u=auth.currentUser;return googleCred().then(function(cred){if(!u)return auth.signInWithCredential(cred);return u.linkWithCredential(cred).catch(function(e){if(e&&(e.code==='auth/credential-already-in-use'||e.code==='auth/email-already-in-use'||e.code==='auth/account-exists-with-different-credential'))return auth.signInWithCredential(cred);throw e})}).then(function(r){return toUser(r.user)})},
      verify:function(){var u=auth.currentUser;if(!u)return Promise.reject(new Error('Not signed in'));return u.sendEmailVerification()},
      // after confirming an email the server only sees it in a fresh token (display names need a verified account)
      reload:function(){var u=auth.currentUser;if(!u)return Promise.resolve(null);return u.reload().then(function(){var c=auth.currentUser;return c&&c.emailVerified?c.getIdToken(true).catch(function(){}):null}).then(function(){return toUser(auth.currentUser)})},
      signOut:function(){return auth.signOut()},
      reset:function(email){return auth.sendPasswordResetEmail(String(email).trim())},
      deleteAccount:function(){var u=auth.currentUser;return u?u.delete():Promise.resolve()}
    };
    N.store={
      load:function(uid){return db.collection('users').doc(uid).get().then(function(d){return d.exists?d.data():null})},
      save:function(uid,save,meta){var doc=Object.assign({},meta||{},{save:save,updatedAt:Date.now(),serverAt:firebase.firestore.FieldValue.serverTimestamp()});return db.collection('users').doc(uid).set(doc,{merge:true})},
      logPurchase:function(uid,rec){return db.collection('users').doc(uid).collection('purchases').add(Object.assign({},rec,{serverAt:firebase.firestore.FieldValue.serverTimestamp()}))},
      logAd:function(uid,rec){return db.collection('adlog').add(Object.assign({uid:uid},rec,{serverAt:firebase.firestore.FieldValue.serverTimestamp()}))},
      campaigns:function(){return db.collection('ads').doc('campaigns').get().then(function(d){return d.exists?(d.data().list||[]):[]})},
      remove:function(uid){var ref=db.collection('users').doc(uid);
        // personal mail from the developer goes too (1.13)
        var mail=db.collection('mail').doc(uid).collection('m').get().then(function(q){return Promise.all(q.docs.map(function(d){return d.ref.delete()}))}).catch(function(){});
        // and the record of changes from the Command Center (1.21)
        var adm=db.collection('adm').doc(uid).collection('ops').get().then(function(q){return Promise.all(q.docs.map(function(d){return d.ref.delete()}))}).catch(function(){});
        // and the tech support conversation (1.22)
        var sup=db.collection('sup').doc(uid).collection('m').get().then(function(q){return Promise.all(q.docs.map(function(d){return d.ref.delete()}))}).then(function(){return db.collection('sup').doc(uid).delete()}).catch(function(){});
        // and the list of phones this account played on (1.24.4, kept only to stop a banned player coming back)
        var dev=db.collection('devs').doc(uid).delete().catch(function(){});
        return Promise.all([mail,adm,sup,dev,ref.collection('purchases').get().then(function(q){return Promise.all(q.docs.map(function(d){return d.ref.delete()}))}).catch(function(){})]).then(function(){return ref.delete()})}
    };
    /* Leaderboards: lb/{uid} (level, credits) and lbw_<week>/{uid} (best galaxy value that week).
       Firestore rules check types, that numbers only go up, and a 20 s rate limit. */
    function col(board,wk){return board==='week'?db.collection('lbw_'+wk):db.collection('lb')}
    function rows(q){return q.get().then(function(s){return s.docs.map(function(d){return Object.assign({uid:d.id},d.data())})})}
    N.lb={
      // Two separate writes. If the rules refuse because the stored entry is ahead of this save (after a reset or loading an
      // older save), replace the entry: delete, then write fresh. Other refusals (e.g. the 20 s rate limit) are passed back.
      submit:function(uid,e,wk,w){function put(ref,data,ahead){var ts=firebase.firestore.FieldValue.serverTimestamp();return ref.set(Object.assign({},data,{up:ts})).catch(function(err){if(!err||err.code!=='permission-denied')throw err;return ref.get().then(function(d){if(d.exists&&ahead(d.data()))return ref.delete().then(function(){return ref.set(Object.assign({},data,{up:firebase.firestore.FieldValue.serverTimestamp()}))});throw err})})}
        var p1=put(db.collection('lb').doc(uid),e,function(o){return (o.xp||0)>e.xp||(o.cr||0)>e.cr||(o.pr||0)>e.pr});
        var p2=w?put(db.collection('lbw_'+wk).doc(uid),w,function(o){return (o.wg||0)>w.wg}):Promise.resolve();
        return Promise.all([p1,p2])},
      top:function(board,f,n,wk){return rows(col(board,wk).orderBy(f,'desc').limit(n))},
      above:function(board,f,v,n,wk){return rows(col(board,wk).where(f,'>',v).orderBy(f,'asc').limit(n))},
      below:function(board,f,v,n,wk){return rows(col(board,wk).where(f,'<',v).orderBy(f,'desc').limit(n))},
      count:function(board,f,v,wk){var q=col(board,wk);if(v!=null)q=q.where(f,'>',v);if(typeof q.count!=='function')return Promise.resolve(null);return q.count().get().then(function(s){return s.data().count}).catch(function(){return null})},
      // 1.22: one player's all-time entry, for their profile
      get:function(uid){return db.collection('lb').doc(uid).get().then(function(d){return d.exists?Object.assign({uid:d.id},d.data()):null})},
      remove:function(uid,wks){wks=[].concat(wks||[]).filter(Boolean);return Promise.all([db.collection('lb').doc(uid).delete().catch(function(){})].concat(wks.map(function(wk){return db.collection('lbw_'+wk).doc(uid).delete().catch(function(){})})))}
    };
    /* Anonymous play check-ins and in-game feedback. Writes need no account; the rules only allow these exact fields.
       Not awaited by the game: Firestore keeps the write queued while offline and sends it later. */
    /* Meteor shower events (1.13): everyone reads one document; only the developer account can write it (see firestore.rules). */
    N.events={
      get:function(){return db.collection('config').doc('events').get().then(function(d){return d.exists?d.data():null})},
      set:function(d){return db.collection('config').doc('events').set(d)}
    };
    /* Live ops (1.13): messages of the day, personal mail, meteor events and store sales (see firestore.rules).
       Everyone can read them without an account; only the developer account writes (the Command Center). */
    var FV=firebase.firestore.FieldValue;
    N.live={
      // cb(kind, data): kind 'motd' (list of {id,...}), 'live' (the config/live doc or null). Returns a function that stops listening.
      watch:function(cb){var offs=[];
        offs.push(db.collection('motd').where('end','>',Date.now()).onSnapshot(function(q){cb('motd',q.docs.map(function(d){return Object.assign({},d.data(),{id:d.id})}))},function(e){console.warn('[OF] motd',e&&e.code)}));
        offs.push(db.collection('config').doc('live').onSnapshot(function(d){cb('live',d.exists?d.data():null)},function(e){console.warn('[OF] live',e&&e.code)}));
        // 1.22: monuments in the galaxy, and the oldest game version allowed to play
        offs.push(db.collection('config').doc('mon').onSnapshot(function(d){cb('mon',d.exists?d.data():null)},function(e){console.warn('[OF] mon',e&&e.code)}));
        offs.push(db.collection('config').doc('ver').onSnapshot(function(d){cb('ver',d.exists?d.data():null)},function(e){console.warn('[OF] ver',e&&e.code)}));
        // 1.22: player tags and name colours (the Command Center's Tags tab, or the developer in the game)
        offs.push(db.collection('config').doc('tags').onSnapshot(function(d){cb('tags',d.exists?d.data():null)},function(e){console.warn('[OF] tags',e&&e.code)}));
        // 1.23: Shop items from the server (the Command Center's Shop items page): the list; drawings come one by one (ccArt)
        offs.push(db.collection('config').doc('cc').onSnapshot(function(d){cb('cc',d.exists?d.data():null)},function(e){console.warn('[OF] cc',e&&e.code)}));
        // 1.23: what's switched off, and the economy numbers changed from the built-in ones (the Command Center's Switches and Economy pages)
        offs.push(db.collection('config').doc('off').onSnapshot(function(d){cb('off',d.exists?d.data():null)},function(e){console.warn('[OF] off',e&&e.code)}));
        offs.push(db.collection('config').doc('econ').onSnapshot(function(d){cb('econ',d.exists?d.data():null)},function(e){console.warn('[OF] econ',e&&e.code)}));
        return function(){offs.forEach(function(f){try{f()}catch(e){}})}},
      // 1.23: a Shop item's drawing, version v or newer: from Firestore's own offline cache when it has that version, else the server
      ccArt:function(id,v){var ref=db.collection('cc_art').doc(id);function data(d){return d&&d.exists?d.data():null}function server(){return ref.get().then(data)}
        return ref.get({source:'cache'}).then(function(d){var x=data(d);return x&&(+x.v||0)>=(v||0)?x:server()},server)},
      // images come from Firestore's own offline cache when it has them, so each one is downloaded once
      img:function(id){var ref=db.collection('motd_img').doc(id);function v(d){return d&&d.exists?(d.data().d||''):''}
        return ref.get({source:'cache'}).then(function(d){return v(d)||ref.get().then(v)},function(){return ref.get().then(v)})},
      bump:function(id,f){var o={};o[f]=FV.increment(1);return db.collection('motd_stat').doc(id).update(o)},
      mail:function(uid,cb){return db.collection('mail').doc(uid).collection('m').onSnapshot(function(q){cb(q.docs.map(function(d){return Object.assign({},d.data(),{id:d.id})}))},function(e){console.warn('[OF] mail',e&&e.code)})},
      mailFlag:function(uid,id,f){var o={};o[f]=true;return db.collection('mail').doc(uid).collection('m').doc(id).update(o)},
      // the developer's test panel: change config/live (fn gets the current doc and returns the new one)
      // 1.22: the developer edits tags in the game (the rules allow only the developer account)
      putTags:function(fn){var ref=db.collection('config').doc('tags');return db.runTransaction(function(tx){return tx.get(ref).then(function(d){var cur=d.exists?d.data():{};var nx=fn({defs:cur.defs||[],who:cur.who||{}});tx.set(ref,{defs:nx.defs||[],who:nx.who||{},up:firebase.firestore.FieldValue.serverTimestamp()})})})},
      putLive:function(fn){var ref=db.collection('config').doc('live');return db.runTransaction(function(tx){return tx.get(ref).then(function(d){var cur=d.exists?d.data():{};var nx=fn({events:cur.events||[],sales:cur.sales||[]});tx.set(ref,{events:nx.events||[],sales:nx.sales||[],up:Date.now()})})})}
    };
    /* Player profiles (1.21): the Command Center writes changes to adm/{uid}/ops/{id} (give, take or set currency and
       boosters); the game reads the ones not done yet, applies each once and marks it done with what it changed. */
    N.adm={
      watch:function(uid,cb){return db.collection('adm').doc(uid).collection('ops').where('done','==',false).onSnapshot(function(q){cb(q.docs.map(function(d){return Object.assign({},d.data(),{id:d.id})}))},function(e){console.warn('[OF] adm',e&&e.code)})},
      done:function(uid,id,res){return db.collection('adm').doc(uid).collection('ops').doc(id).update({done:true,doneAt:Date.now(),res:res||null})}
    };
    /* Tech support (1.22): one conversation per player. sup/{uid} keeps the newest line, when the player last wrote and
       which message that was (the rules use them for a 6 s limit and one message per write), sup/{uid}/m/{id} the messages. The player writes text; the developer
       writes replies and gifts from the Command Center; the player marks a reply seen or its gift claimed. */
    N.sup={
      watch:function(uid,cb){return db.collection('sup').doc(uid).collection('m').orderBy('at','desc').limit(80).onSnapshot(function(q){cb(q.docs.map(function(d){var x=d.data({serverTimestamps:'estimate'});var at=x.at&&x.at.toMillis?x.at.toMillis():(+x.at||Date.now());return Object.assign({},x,{id:d.id,at:at})}))},function(e){console.warn('[OF] sup',e&&e.code)})},
      send:function(uid,t,v,n){var b=db.batch(),ts=FV.serverTimestamp();var th=db.collection('sup').doc(uid);
        var r=th.collection('m').doc();b.set(th,{pAt:ts,last:String(t).slice(0,120),pn:n,v:String(v||'?').slice(0,12),mid:r.id},{merge:true});b.set(r,{from:'p',t:String(t).slice(0,500),at:ts});return b.commit()},
      flag:function(uid,id,f){var o={};o[f]=true;return db.collection('sup').doc(uid).collection('m').doc(id).update(o)}
    };
    /* Display names (1.13): names/{key} claims a name, dn/{uid} holds it. The rules check the format, that the name is
       free, and that it changes at most once every 30 days. */
    N.names={
      get:function(uid){return db.collection('dn').doc(uid).get().then(function(d){return d.exists?d.data():null}).then(function(d){if(d&&d.at&&d.at.toMillis)d.at=d.at.toMillis();return d})},
      // who holds a name: null (free) or the uid
      holder:function(key){return db.collection('names').doc(key).get().then(function(d){return d.exists?(d.data().uid||'?'):null})},
      set:function(uid,name,key,old){var b=db.batch(),ts=FV.serverTimestamp();var oldKey=old&&old.key||'';
        if(oldKey!==key)b.set(db.collection('names').doc(key),{uid:uid,at:ts});
        if(oldKey&&oldKey!==key)b.delete(db.collection('names').doc(oldKey));
        b.set(db.collection('dn').doc(uid),{name:name,key:key,at:ts,n:(old&&old.n||0)+1});
        return b.commit()},
      // giving the name up (deleting the account): the doc is emptied and the claim deleted, in one write
      remove:function(uid,key){var b=db.batch();b.update(db.collection('dn').doc(uid),{name:'',key:''});if(key)b.delete(db.collection('names').doc(key));return b.commit()},
      // reporting a display name on the leaderboards: one report per reporter and name holder (reports/{by}_{uid}); only the developer reads them
      report:function(by,uid,name,why){return db.collection('reports').doc(by+'_'+uid).set({uid:uid,name:String(name||'').slice(0,16),why:why,by:by,at:FV.serverTimestamp()})}
    };
    N.ping={
      send:function(id,d){return db.collection('plays').doc(id).set(Object.assign({},d,{up:firebase.firestore.FieldValue.serverTimestamp()}))},
      feedback:function(d){return db.collection('feedback').add(Object.assign({},d,{at:firebase.firestore.FieldValue.serverTimestamp()}))}
    };
    // CORS-free HTTP for VAST tags (agency ad servers rarely send CORS headers). Uses Capacitor's native HTTP when available.
    N.http={get:function(url){var CH=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.CapacitorHttp;if(CH)return CH.get({url:url,responseType:'text'}).then(function(r){if(r.status>=400)throw new Error('HTTP '+r.status);return typeof r.data==='string'?r.data:JSON.stringify(r.data)});return fetch(url).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.text()})}};
    // resolve the ready promise only once Firebase has restored the saved sign-in (so the game knows who is playing before it starts)
    return new Promise(function(res){var done=false;var off=auth.onAuthStateChanged(function(){if(!done){done=true;try{off()}catch(e){}res()}});setTimeout(function(){if(!done){done=true;res()}},6000)});
  }).catch(function(e){console.error('[OF] Firebase failed to load',e);N.auth=null;N.store=null});

  /* ---- Google Play Billing (cordova-plugin-purchase v13) ---- */
  var prices={};var pending={};
  function initIap(){
    if(!window.CdvPurchase){return}
    var store=CdvPurchase.store,PT=CdvPurchase.ProductType,PL=CdvPurchase.Platform;
    var skus=(window.OF_SKUS||[]);
    store.verbosity=CdvPurchase.LogLevel.WARNING;
    store.register(skus.map(function(s){return{id:s.sku,type:s.once?PT.NON_CONSUMABLE:PT.CONSUMABLE,platform:PL.GOOGLE_PLAY}}));
    store.when().productUpdated(function(p){var o=p.getOffer&&p.getOffer();var pr=o&&o.pricingPhases&&o.pricingPhases[0];if(pr)prices[p.id]={price:pr.price,title:p.title}})
      .approved(function(tx){tx.finish()})
      .finished(function(tx){(tx.products||[]).forEach(function(pr){var r=pending[pr.id];if(r){delete pending[pr.id];r.resolve({ok:true,token:tx.purchaseId||null,orderId:tx.transactionId||null})}})});
    store.error(function(err){var ids=Object.keys(pending);ids.forEach(function(id){var r=pending[id];delete pending[id];r.resolve({ok:false,cancelled:err&&err.code===CdvPurchase.ErrorCode.PAYMENT_CANCELLED,error:err&&err.message||'Purchase failed'})})});
    store.initialize([PL.GOOGLE_PLAY]).then(function(){store.update()});
    N.iap={
      prices:function(){return prices},
      buy:function(sku){return new Promise(function(resolve){var p=store.get(sku,PL.GOOGLE_PLAY);var offer=p&&p.getOffer();if(!offer){resolve({ok:false,error:'This item is not available yet'});return}pending[sku]={resolve:resolve};offer.order().then(function(err){if(err){delete pending[sku];resolve({ok:false,cancelled:err.code===CdvPurchase.ErrorCode.PAYMENT_CANCELLED,error:err.message||'Purchase failed'})}})})},
      restore:function(){return store.restorePurchases()},
      // 1.16: a one-time product the account already owns (the Commander License), e.g. after a reinstall
      owned:function(sku){try{var p=store.get(sku,PL.GOOGLE_PLAY);return !!(p&&p.owned)}catch(e){return false}}
    };
  }
  document.addEventListener('deviceready',initIap,false);
  if(!isCap)setTimeout(function(){if(!N.iap)console.info('[OF] Billing available only in the Android app.')},1500);


  /* ---- Keep the screen on while playing: a KeepAwake plugin when the build has one (the game falls back to the Screen Wake Lock API) ---- */
  (function(){
    if(!isCap)return;var KA;try{if(!window.Capacitor.isPluginAvailable('KeepAwake'))return;KA=window.Capacitor.registerPlugin('KeepAwake')}catch(e){return}
    N.awake={keep:function(){return KA.keepAwake()},allow:function(){return KA.allowSleep()}};
  })();

  /* ---- Local notifications (@capacitor/local-notifications): rover back, daily reward, offline cap ---- */
  (function(){
    if(!isCap)return;var LN;try{if(!window.Capacitor.isPluginAvailable('LocalNotifications'))return;LN=window.Capacitor.registerPlugin('LocalNotifications')}catch(e){return}
    N.notify={
      request:function(){return LN.requestPermissions().then(function(r){return r&&r.display==='granted'})},
      cancelAll:function(){return LN.getPending().then(function(r){var list=(r&&r.notifications)||[];if(list.length)return LN.cancel({notifications:list.map(function(n){return{id:n.id}})})}).catch(function(){})},
      schedule:function(list){return N.notify.cancelAll().then(function(){if(!list.length)return;return LN.schedule({notifications:list.map(function(x){return{id:x.id,title:x.title,body:x.body,schedule:{at:new Date(x.at),allowWhileIdle:true},smallIcon:'ic_stat_notify'}})})}).catch(function(e){console.warn('[OF] notify',e)})}
    };
  })();

  /* ---- Rewarded ads (AdMob via @capacitor-community/admob) ---- */
  (function(){
    var A=window.ADMOB;if(!isCap||!A||!A.rewardedId||A.rewardedId.indexOf('PASTE')===0)return;
    var AdMob;try{AdMob=window.Capacitor.registerPlugin('AdMob')}catch(e){return}
    var loaded=false,loading=false,pendingShow=null;
    function prep(){if(loading||loaded)return;loading=true;AdMob.prepareRewardVideoAd({adId:A.rewardedId,isTesting:!!A.testing}).then(function(){loaded=true;loading=false}).catch(function(){loading=false;setTimeout(prep,30000)})}
    AdMob.addListener('onRewardedVideoAdLoaded',function(){loaded=true;loading=false});
    AdMob.addListener('onRewardedVideoAdFailedToLoad',function(){loaded=false;loading=false;setTimeout(prep,30000)});
    AdMob.addListener('onRewardedVideoAdReward',function(){if(pendingShow)pendingShow.rewarded=true});
    AdMob.addListener('onRewardedVideoAdDismissed',function(){var p=pendingShow;pendingShow=null;loaded=false;prep();if(p)p.resolve({ok:true,rewarded:!!p.rewarded,closed:!p.rewarded})});
    AdMob.addListener('onRewardedVideoAdFailedToShow',function(e){var p=pendingShow;pendingShow=null;loaded=false;prep();if(p)p.resolve({ok:false,error:'The ad could not be shown'})});
    AdMob.initialize({initializeForTesting:!!A.testing,testingDevices:A.testDevices||[]}).then(function(){
      // GDPR / UMP consent form where required (EEA, UK). Non-EU users never see it.
      return AdMob.requestConsentInfo().then(function(info){if(info&&info.isConsentFormAvailable&&info.status==='REQUIRED')return AdMob.showConsentForm()}).catch(function(){})
    }).then(prep).catch(function(e){console.warn('[OF] AdMob init failed',e)});
    N.ads={
      ready:function(){return loaded},
      show:function(kind){return new Promise(function(resolve){if(!loaded){prep();resolve({ok:false,error:'The ad is still loading, try again in a moment'});return}pendingShow={resolve:resolve,rewarded:false};AdMob.showRewardVideoAd().catch(function(){var p=pendingShow;pendingShow=null;loaded=false;prep();if(p)p.resolve({ok:false,error:'The ad could not be shown'})})})}
    };
  })();

  /* ---- Analytics (1.17): a few anonymous events about how the game is played, through @capacitor-firebase/analytics.
     The player can turn it off in Settings (the game calls enable(false)). Nothing here when the plugin isn't in the build. ---- */
  (function(){var ok=false;try{ok=isCap&&!!window.Capacitor.registerPlugin&&window.Capacitor.isPluginAvailable('FirebaseAnalytics')}catch(e){}
    var P=null;function fa(){if(!P)P=window.Capacitor.registerPlugin('FirebaseAnalytics');return P}
    function call(f){if(!ok)return;try{var r=f(fa());if(r&&r.catch)r.catch(function(e){console.warn('[OF] analytics',e)})}catch(e){console.warn('[OF] analytics',e)}}
    N.analytics={on:ok,
      log:function(name,params){call(function(a){return a.logEvent({name:name,params:params||{}})})},
      screen:function(name){call(function(a){return a.setCurrentScreen({screenName:name})})},
      enable:function(on){call(function(a){return a.setEnabled({enabled:!!on})})}};
  })();

  window.OF_NATIVE=N;
})();
