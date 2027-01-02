import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {getFirestore,doc,collection,getDocFromServer,onSnapshot,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
const app=initializeApp({apiKey:'AIzaSyA0Rb7-rshd-fUxivUjJUp-TjcUR5wXKhE',authDomain:'choboband-up.firebaseapp.com',projectId:'choboband-up',storageBucket:'choboband-up.firebasestorage.app',messagingSenderId:'675611515272',appId:'1:675611515272:web:f7d69e9dbcac4f40f2423d'}),db=getFirestore(app),auth=getAuth(app);
let epoch=0,offs=[],needsResume=false;
const status=t=>{const ok=t.includes('· 공동 악보');const el=document.getElementById('cloudStatus');el.textContent=t;el.hidden=ok;document.getElementById('loginLink').hidden=ok;document.getElementById('reconnect').hidden=ok||!(/실패|오프라인|접근 권한/.test(t));};
function clear(){epoch++;for(const f of offs)f();offs=[];window.scoreClear()}
const canBackground=()=>document.getElementById('editor').hidden||!document.getElementById('player').hidden;
function pauseForBackground(){needsResume=true;clear();status('화면 복귀 시 서버 권한을 다시 확인해요')}
async function connect(u){
 clear();const token=epoch;
 if(document.visibilityState==='hidden'){needsResume=true;status('화면 복귀 시 서버 권한을 다시 확인해요');return}
 needsResume=false;
 if(!u){status('밴드 로그인 필요');return}
 if(!u.isAnonymous&&(!u.emailVerified||!u.email)){status('인증된 Google 계정으로 로그인하세요');return}
 status('서버에서 밴드 및 권한 확인 중…');
 const active=()=>token===epoch;
 const fail=(e)=>{if(active()){clear();status('접근 권한 또는 연결을 확인하세요. '+(e?.code||''))}};
 try{
  const profileRef=doc(db,'users',u.uid),profile=await getDocFromServer(profileRef);if(!active())return;
  const b=profile.data()?.activeBand;if(!b){status('밴드를 먼저 선택하세요');return}
  if(typeof b!=='string'||b.length>100||b.includes('/')||b==='.'||b==='..')throw Error('잘못된 밴드 정보');
  const bandRef=doc(db,'bands',b),band=await getDocFromServer(bandRef);if(!active())return;if(!band.exists())throw Error('밴드 없음');
  const owner=!u.isAnonymous&&band.data()?.ownerUid===u.uid,coll=collection(db,'bands',b,'practiceScores');
  const verified={profile:false,band:false,member:owner,scores:false};let rows=[],invalid=0,shown=false;
  function sync(){if(!active())return;if(Object.values(verified).every(Boolean)){window.scoreRows(rows);shown=true;status((band.data().name||'밴드')+' · '+(owner?'관리자':'밴드원')+' · 공동 악보'+(invalid?' · 형식 오류 '+invalid+'개 제외':''));}else{if(shown){window.scoreSuspend();shown=false;}status('서버 권한 확인 중 · 오프라인 악보는 표시하지 않아요')}}
  function watch(ref,key,handle){offs.push(onSnapshot(ref,{includeMetadataChanges:true},s=>{if(!active())return;if(s.metadata.fromCache){verified[key]=false;sync();return}if(s.metadata.hasPendingWrites){if(key!=='scores'){verified[key]=false;sync()}return}handle(s);},fail))}
  window.scoreConnect({async persist(change){
   const allowed=()=>active()&&owner&&Object.values(verified).every(Boolean)&&auth.currentUser?.uid===u.uid;
   if(!allowed())throw Error('권한 또는 서버 연결 만료');
   const {id,before,next}=change;if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(id))throw Error('악보 ID 오류');
   const payload=next===null?null:JSON.stringify(window.scoreValidate(next));
   if(payload!==null&&new TextEncoder().encode(payload).length>700000)throw Error('악보 용량 초과');
   await runTransaction(db,async tx=>{if(!allowed())throw Error('권한 또는 서버 연결 만료');const ref=doc(db,'bands',b,'practiceScores',id),snap=await tx.get(ref);if(!allowed())throw Error('권한 또는 서버 연결 만료');if(snap.exists()!==(before!==null)||(snap.exists()&&snap.data().payload!==before))throw Error('다른 기기에서 변경됐어요. 최신 악보를 다시 열어 수정하세요.');if(payload===null){if(snap.exists())tx.delete(ref)}else if(payload!==before)tx.set(ref,{payload,updatedAt:serverTimestamp()});});
  }},owner);
  window.scoreRecordScope(u.uid,b);
  watch(profileRef,'profile',s=>{if(s.data()?.activeBand!==b){connect(u);return}verified.profile=true;sync()});
  watch(bandRef,'band',s=>{if(!s.exists()||(owner&&s.data()?.ownerUid!==u.uid)||(!owner&&s.data()?.ownerUid===u.uid)){connect(u);return}verified.band=true;sync()});
  if(!owner)watch(doc(db,'bands',b,u.isAnonymous?'requests':'members',u.isAnonymous?u.uid:u.email),'member',s=>{if(!s.exists()||(u.isAnonymous&&s.data()?.approved!==true)){fail({code:'permission-denied'});return}verified.member=true;sync()});
  watch(coll,'scores',s=>{rows=[];invalid=0;for(const d of s.docs){try{const payload=d.data().payload;if(typeof payload!=='string')throw Error('invalid');const score=window.scoreValidate(JSON.parse(payload));rows.push({id:d.id,score,payload})}catch{invalid++}}verified.scores=true;sync()});
 }catch(e){if(active()){clear();status('연결 실패 · '+(e.code||e.message))}}
}
onAuthStateChanged(auth,connect);
document.getElementById('reconnect').onclick=()=>connect(auth.currentUser);
window.addEventListener('offline',()=>{clear();status('오프라인 · 공동 악보는 서버 연결 후 이용할 수 있어요')});
window.addEventListener('online',()=>connect(auth.currentUser));

// Hidden practice/list sessions are disposed. Do not clear the active editor for
// a native Android JSON file picker (its permission listeners remain active).
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden'){if(canBackground())pauseForBackground()}
 else if(needsResume)connect(auth.currentUser);
});
window.addEventListener('pagehide',()=>{needsResume=true;clear()});
window.addEventListener('pageshow',e=>{if(e.persisted||needsResume)connect(auth.currentUser)});
