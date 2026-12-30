import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { getFirestore, doc, getDocFromServer, setDoc, onSnapshot, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
const app=initializeApp({apiKey:'AIzaSyA0Rb7-rshd-fUxivUjJUp-TjcUR5wXKhE',authDomain:'choboband-up.firebaseapp.com',projectId:'choboband-up',storageBucket:'choboband-up.firebasestorage.app',messagingSenderId:'675611515272',appId:'1:675611515272:web:f7d69e9dbcac4f40f2423d'});
const auth=getAuth(app),db=getFirestore(app),$=id=>document.getElementById(id);
const ref=doc(db,'publicNotices','next'),configRef=doc(db,'noticeConfig','admin');
let latest={},allowed=false,epoch=0;
function render(d){latest=d||{}; $('homeNext').textContent=d?.date?[d.date,d.time,d.place].filter(Boolean).join(' · '):'등록된 합주 일정이 없어요.'; $('homeGoal').textContent=d?.songs||'연습곡 미정'; $('homeGoal').style.whiteSpace='pre-line'; $('publicNotice').textContent=d?.memo||'';}
onSnapshot(ref,{includeMetadataChanges:true},snap=>{if(!snap.metadata.fromCache){render(snap.data());if(allowed&&!$('noticeEditor').open)fill();}},()=>{$('homeNext').textContent='공개 공지를 불러올 수 없어요.';});
function fill(){for(const [id,key] of Object.entries({noticeDate:'date',noticeTime:'time',noticePlace:'place',noticeSongs:'songs',noticeMemo:'memo'}))$(id).value=latest[key]||'';}
async function check(u){const token=++epoch;allowed=false;$('noticeEditor').hidden=true;if(!u||u.isAnonymous)return false;try{const snap=await getDocFromServer(configRef);if(auth.currentUser?.uid!==u.uid)return false;allowed=snap.data()?.uid===u.uid;if(allowed){$('noticeEditor').hidden=false;fill();}return allowed;}catch{return false;}}
onAuthStateChanged(auth,u=>{check(u);});
$('noticeAdmin').onclick=async()=>{try{const u=auth.currentUser;const result=u&&!u.isAnonymous?u:(await signInWithPopup(auth,new GoogleAuthProvider())).user;if(await check(result)){$('noticeEditor').open=true;$('noticeStatus').textContent='공개할 정보만 입력하세요.';}else $('noticeStatus').textContent='관리자 권한이 없거나 초기 설정이 필요합니다.';}catch(e){$('noticeStatus').textContent='로그인 실패: '+e.code;}};
$('noticeForm').onsubmit=async e=>{e.preventDefault();if(!allowed)return;const btn=e.target.querySelector('button');btn.disabled=true;try{await setDoc(ref,{date:$('noticeDate').value,time:$('noticeTime').value,place:$('noticePlace').value.trim(),songs:$('noticeSongs').value.trim(),memo:$('noticeMemo').value.trim(),updatedAt:serverTimestamp()});$('noticeStatus').textContent='공개 공지 저장 완료';}catch(e){$('noticeStatus').textContent='저장 실패: '+e.code;}finally{btn.disabled=false;}};
