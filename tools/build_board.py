"""The Command Center's board viewer: a copy of the game (www from the game kit, 1.25.8 or newer) that shows the boards
the Command Center copies in, with the rivals added, drawn by the game itself. Firebase is an in-memory stand-in
(fb/), so nothing it does reaches the server. python3 tools/build_board.py <game www dir>"""
import sys,os,shutil,re
W=sys.argv[1];H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));O=os.path.join(H,'board')
if os.path.isdir(O):shutil.rmtree(O)
os.makedirs(O)
for d in ['th','icons']:shutil.copytree(os.path.join(W,d),os.path.join(O,d))
s=open(os.path.join(W,'index.html'),encoding='utf-8').read()
assert 'const POP={' in s,'needs the 1.25.8 game (with the pop module)'
v=open(os.path.join(H,'tools','viewer.js'),encoding='utf-8').read();assert '</script>' not in v
mark='/* bootstrap: runs after every module is defined */';assert s.count(mark)==1
s=s.replace(mark,v+'\n'+mark)
s=s.replace('<head>','<head><meta name="robots" content="noindex">',1)
open(os.path.join(O,'index.html'),'w',encoding='utf-8').write(s)
os.makedirs(os.path.join(O,'js'));os.makedirs(os.path.join(O,'fb'))
n=open(os.path.join(W,'js','native.js'),encoding='utf-8').read()
n2=n.replace("var FB='https://www.gstatic.com/firebasejs/10.14.1/';","var FB='fb/';");assert n2!=n
open(os.path.join(O,'js','native.js'),'w').write(n2)
open(os.path.join(O,'js','firebase-config.js'),'w').write("window.FIREBASE_CONFIG={apiKey:'viewer',authDomain:'viewer',projectId:'viewer',appId:'viewer'};\n")
open(os.path.join(O,'js','ad-config.js'),'w').write("window.AD_CONFIG={};\n")
shutil.copy(os.path.join(H,'tools','fakefb.js'),os.path.join(O,'fb','firebase-app-compat.js'))
for f in ['firebase-auth-compat.js','firebase-firestore-compat.js']:open(os.path.join(O,'fb',f),'w').write('/* the stand-in is in firebase-app-compat.js */\n')
tot=sum(os.path.getsize(os.path.join(r,f)) for r,_,fs in os.walk(O) for f in fs);print('board/',round(tot/1e6,1),'MB')
