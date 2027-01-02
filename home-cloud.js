import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { getFirestore, doc, collection, getDocFromServer, setDoc, onSnapshot, serverTimestamp, runTransaction } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
const app=initializeApp({apiKey:'AIzaSyA0Rb7-rshd-fUxivUjJUp-TjcUR5wXKhE',authDomain:'choboband-up.firebaseapp.com',projectId:'choboband-up',storageBucket:'choboband-up.firebasestorage.app',messagingSenderId:'675611515272',appId:'1:675611515272:web:f7d69e9dbcac4f40f2423d'});
const auth=getAuth(app),db=getFirestore(app),$=id=>document.getElementById(id);
const ref=doc(db,'publicNotices','next'),configRef=doc(db,'noticeConfig','admin');
let latest={},allowed=false,epoch=0,bandSongs=null,bandUnsub=null,profileUnsub=null;
const normCover=x=>String(x||'').normalize('NFC').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();
const coverCatalog=[['새소년','난춘','https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/9d/83/29/9d832953-ab16-06cc-d0e1-3adf8f5f9e11/SESONEON_NANCHUN_3000.jpg/600x600cc.webp'],['한로로','사랑하게 될 거야','https://i.ytimg.com/vi/h0KIWaUEIgQ/hqdefault.jpg'],['Xdinary Heroes','Strawberry Cake','', 'Hello, world!'],['버즈','나에게로 떠나는 여행','','Buzz Effect'],['버스커버스커','첫사랑','','버스커 버스커'],['델리스파이스','차우차우','','Deli Spice'],['버즈','활주','','활주']];
function knownCover(name){const k=normCover(name);return coverCatalog.find(([a,t])=>[normCover(t),normCover(a+t),normCover(t+a)].includes(k))}
function putCover(el,url,mv=false){el.textContent='♫';if(!url)return;const img=document.createElement('img');img.alt='';img.referrerPolicy='no-referrer';if(mv)img.className='mv';img.onerror=()=>{if(img.parentNode===el)el.textContent='♫'};img.src=url;el.replaceChildren(img)}
function lookupCover(el,known){if(!known?.[3])return;const cb='bandCover'+(++coverSeq);const script=document.createElement('script');const cleanup=()=>{delete window[cb];script.remove()};window[cb]=data=>{const a=normCover(known[0]), album=normCover(known[3]);const aliases=known[0]==='버즈'?['buzz']:known[0]==='델리스파이스'?['delispice']:known[0]==='버스커버스커'?['buskerbusker']:[];const hit=data.results?.find(r=>[a,...aliases].includes(normCover(r.artistName))&&normCover(r.collectionName).includes(album));if(hit?.artworkUrl100&&el.isConnected)putCover(el,hit.artworkUrl100.replace(/100x100bb/,'600x600bb'));cleanup()};script.onerror=cleanup;script.src='https://itunes.apple.com/search?country=KR&entity=album&limit=30&term='+encodeURIComponent(known[0]+' '+known[3])+'&callback='+cb;document.head.append(script);setTimeout(cleanup,10000)}
let coverSeq=0;
function sessionDisplay(d,names){const name=names[0]||'';const known=knownCover(name);$('sessionTitle').textContent=known?.[1]||name||'합주곡 미정';$('sessionArtist').textContent=known?.[0]||'';const date=d?.date; $('homeNext').textContent=date?Number(date.slice(5,7))+'월 '+Number(date.slice(8))+'일 ('+'일월화수목금토'[new Date(date+'T12:00:00').getDay()]+')':'등록된 합주 일정이 없어요.';$('sessionTime').textContent=[d?.time,d?.place].filter(Boolean).join(' · ');const art=$('sessionArt');putCover(art,known?.[2]);if(!known?.[2])lookupCover(art,known)}
function renderFuture(d){const root=$('futureSchedules');root.replaceChildren();const now=new Date();const rows=(d?.future||'').split(/\n/).map(x=>x.split('|').map(v=>v.trim())).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x[0])).sort((a,b)=>a[0].localeCompare(b[0]));for(let i=0;i<3;i++){const m=new Date(now.getFullYear(),now.getMonth()+i,1),prefix=m.getFullYear()+'-'+String(m.getMonth()+1).padStart(2,'0');const items=rows.filter(x=>x[0].startsWith(prefix)&&x[0]!==d?.date);if(!items.length&&i===0)continue;for(const item of items.length?items:[[]]){const row=document.createElement('div');row.className='futureSchedule';const label=document.createElement('b'),value=document.createElement('span');label.textContent=(m.getMonth()+1)+'월 합주';value.textContent=item.length?[Number(item[0].slice(8))+'일 ('+'일월화수목금토'[new Date(item[0]+'T12:00:00').getDay()]+')',...item.slice(1)].filter(Boolean).join(' · '):(d?.date?.startsWith(prefix)?'위 일정 참고':'일정 미등록');value.textContent=item.length?(m.getMonth()+1)+'월 '+value.textContent:(m.getMonth()+1)+'월 '+value.textContent;row.append(value);root.append(row)}}}function render(d){latest=d||{};renderFuture(d);const badge=$('dday'),today=new Date();const target=d?.date;const delta=/^\d{4}-\d{2}-\d{2}$/.test(target||'')?Math.round((Date.parse(target)-Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()))/86400000):NaN;badge.hidden=!Number.isFinite(delta)||delta<0;badge.textContent=delta===0?'D-Day':'D-'+delta; $('homeNext').textContent=d?.date?[(Number(d.date.slice(0,4))===new Date().getFullYear()?Number(d.date.slice(5,7))+"월 "+Number(d.date.slice(8))+"일":d.date)+" ("+"일월화수목금토"[new Date(d.date+"T12:00:00").getDay()]+")",d.time,d.place].filter(Boolean).join(' · '):'등록된 합주 일정이 없어요.'; const tempos=Object.create(null),names=[];for(const line of (d?.songs||'').split(/\n/)){const raw=line.trim();if(!raw)continue;const match=raw.match(/^(.*?)\s*\|\s*(\d{2,3})\s*(?:BPM)?$/i);const name=match?match[1].trim():raw;names.push(name);if(match&&+match[2]>=30&&+match[2]<=300)tempos[name]=+match[2];}if(bandSongs!==null){const ordered=[...bandSongs].sort((a,b)=>({planned:0,active:0,done:1,idea:2}[a.status]??3)-({planned:0,active:0,done:1,idea:2}[b.status]??3));window.bandSongNames=ordered.map(s=>[s.artist,s.title].filter(Boolean).join(' - '));for(const s of ordered){const n=[s.artist,s.title].filter(Boolean).join(' - ');if(s.bpm)tempos[n]=s.bpm;else delete tempos[n]}}else delete window.bandSongNames;window.publicSongTempos=tempos;$('homeGoal').textContent=names.join('\n')||'연습곡 미정';window.dispatchEvent(new Event('public-tempos')); sessionDisplay(d,names);$('homeGoal').style.whiteSpace='pre-line'; $('publicNotice').textContent=d?.memo||'';}
onSnapshot(ref,{includeMetadataChanges:true},snap=>{if(!snap.metadata.fromCache){render(snap.data());}},()=>{$('homeNext').textContent='공개 공지를 불러올 수 없어요.';});
onAuthStateChanged(auth,u=>{profileUnsub?.();bandUnsub?.();bandSongs=null;render(latest);if(!u)return;profileUnsub=onSnapshot(doc(db,'users',u.uid),snap=>{bandUnsub?.();bandSongs=null;render(latest);const b=snap.data()?.activeBand;if(b)bandUnsub=onSnapshot(collection(db,'bands',b,'songs'),ss=>{bandSongs=ss.docs.map(d=>d.data());render(latest)},()=>{bandSongs=null;render(latest)})},()=>{bandSongs=null;render(latest)})});
// Recent videos are private: render only after the current profile and query are server-confirmed.
// Listen to metadata-only updates too; cache -> server may not change any document data.
let coverOff, recentSnapshot, covers=[];
let videoProfileOff, videoOff, videoEpoch=0, videoBandEpoch=0, videoBand=null;
function clearRecent(){
  const r=$('recentVideo'); if(!r)return;
  r.replaceChildren(); r.hidden=true;
}
function recentHeader(){
  const r=$('recentVideo'); if(!r)return null;
  r.replaceChildren();
  const head=document.createElement('div'),h=document.createElement('h2'),all=document.createElement('a');
  head.className='row spread'; h.textContent='최근 합주 영상';
  all.className='recentAll'; all.textContent='전체 보기 ›'; all.href='band-cloud.html?tab=videos';
  head.append(h,all); r.append(head); r.hidden=false; return r;
}
function recentStatus(message){
  const r=recentHeader(); if(!r)return;
  const p=document.createElement('small'); p.setAttribute('role','status'); p.textContent=message; r.append(p);
}
function renderRecent(snapshot){
  const videos=snapshot.docs.map(d=>d.data()).filter(v=>typeof v.videoId==='string'&&/^[-_a-zA-Z0-9]{11}$/.test(v.videoId))
    .sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,4);
  if(!videos.length){recentStatus('등록된 영상이 없어요.');return;}
  const r=recentHeader(); if(!r)return;
  const strip=document.createElement('div'); strip.className='recentStrip'; strip.style.setProperty('--video-count',videos.length);
  for(const v of videos){
    const a=document.createElement('a'),icon=document.createElement('b'),title=document.createElement('span'),date=document.createElement('small');
    a.className='recentCard'; a.href='https://www.youtube.com/watch?v='+v.videoId; a.target='_blank'; a.rel='noopener noreferrer';
    const norm=normCover,titleKey=norm(v.title),known=knownCover(v.title);const matches=covers.filter(c=>norm(c.title)&&[norm(c.title),norm(c.artist+c.title),norm(c.title+c.artist)].includes(titleKey));const url=known?.[2]||matches[0]?.coverUrl;putCover(icon,url,known?.[0]==='한로로');if(!url)lookupCover(icon,known); const match=matches[0];title.textContent=match?.title||known?.[1]||v.title||'합주 영상'; title.title=title.textContent; const day=/^\d{4}-\d{2}-\d{2}$/.test(v.date||'')?v.date.slice(5).replace('-','.'):(v.date||'');date.textContent=[match?.artist||known?.[0],day].filter(Boolean).join(' · ');
    a.append(icon,title,date); strip.append(a);
  }
  r.append(strip);
}
function stopVideoQuery(){
  ++videoBandEpoch; coverOff?.();coverOff=undefined;covers=[];recentSnapshot=null; videoOff?.(); videoOff=undefined; videoBand=null;
}
onAuthStateChanged(auth,u=>{
  const t=++videoEpoch;
  videoProfileOff?.(); videoProfileOff=undefined; stopVideoQuery(); clearRecent();
  if(!u||u.isAnonymous||!u.emailVerified||!u.email)return;
  recentStatus('합주 영상 연결 확인 중…');
  videoProfileOff=onSnapshot(doc(db,'users',u.uid),{includeMetadataChanges:true},s=>{
    if(t!==videoEpoch)return;
    if(s.metadata.fromCache||s.metadata.hasPendingWrites){
      stopVideoQuery(); recentStatus('밴드 연결 확인 중… 인터넷 연결을 확인해 주세요.'); return;
    }
    const b=s.data()?.activeBand;
    if(typeof b!=='string'||!b.trim()){stopVideoQuery(); clearRecent(); return;}
    // Unrelated profile/metadata events must not reset a working video listener.
    if(videoBand===b&&videoOff)return;
    stopVideoQuery(); videoBand=b; const bt=videoBandEpoch;
    recentStatus('최근 합주 영상 불러오는 중…');
    coverOff=onSnapshot(collection(db,'bands',b,'practiceScores'),{includeMetadataChanges:true},ss=>{if(t!==videoEpoch||bt!==videoBandEpoch)return;covers=[];if(!ss.metadata.fromCache&&!ss.metadata.hasPendingWrites){for(const d of ss.docs){try{const c=JSON.parse(d.data().payload),u=new URL(c.coverUrl);if(u.protocol==='https:'&&!u.username&&!u.password)covers.push({title:c.title,artist:c.artist,coverUrl:u.href})}catch{}}}if(recentSnapshot)renderRecent(recentSnapshot)},()=>{covers=[];if(recentSnapshot)renderRecent(recentSnapshot)});
    videoOff=onSnapshot(collection(db,'bands',b,'videos'),{includeMetadataChanges:true},ss=>{
      if(t!==videoEpoch||bt!==videoBandEpoch)return;
      if(ss.metadata.fromCache||ss.metadata.hasPendingWrites){recentSnapshot=null;recentStatus('영상 서버 확인 중… 인터넷 연결을 확인해 주세요.');return;}
      recentSnapshot=ss;renderRecent(ss);
    },e=>{
      if(t!==videoEpoch||bt!==videoBandEpoch)return;
      console.warn('최근 합주 영상 조회 실패',e?.code||'unknown');
      stopVideoQuery(); recentStatus('영상 접근 권한 또는 연결을 확인해 주세요.');
    });
  },e=>{
    if(t!==videoEpoch)return;
    console.warn('최근 합주 영상 밴드 연결 확인 실패',e?.code||'unknown');
    stopVideoQuery(); recentStatus('밴드 연결을 확인해 주세요.');
  });
});

// Activity is opt-in and tied to the authenticated UID, never to an IP address.
import { increment } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
const activityConsent=document.createElement('label');activityConsent.className='check';activityConsent.innerHTML='<input type="checkbox"> 관리자에게 내 접속·기능 사용·연습 도장 기록 제공 (선택)';$('appSettings')?.append(activityConsent);const consent=activityConsent.querySelector('input');
let activityUser=null,activityBand=null;const dateKey=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
async function recordActivity(kind,detail={}){const u=activityUser,b=activityBand;if(!u||!b||!consent.checked)return;const date=detail.date||dateKey();const r=doc(db,'bands',b,'activity',u.uid+'_'+date);let payload={uid:u.uid,date,name:u.displayName||u.email||localStorage.getItem('choboband-nickname')||'친구 참여',updatedAt:serverTimestamp()};if(kind==='practice')payload.marked=!!detail.marked;else payload[kind]=increment(1);try{await setDoc(r,payload,{merge:true})}catch(e){console.warn('활동 기록 저장 실패',e.code)}}
function visit(){if(document.hidden||!activityUser||!activityBand||!consent.checked)return;const k='up-visit-'+activityUser.uid+'-'+activityBand;let last=Number(localStorage.getItem(k)||0);if(Date.now()-last<30*60000)return;localStorage.setItem(k,String(Date.now()));recordActivity('visits')}
let activityUnsub;onAuthStateChanged(auth,u=>{activityUnsub?.();activityUser=u;activityBand=null;consent.checked=!!u&&localStorage.getItem('up-consent-'+u.uid)==='yes';consent.disabled=!u;if(u)activityUnsub=onSnapshot(doc(db,'users',u.uid),s=>{activityBand=s.data()?.activeBand||null;visit()})});consent.onchange=()=>{if(activityUser)localStorage.setItem('up-consent-'+activityUser.uid,consent.checked?'yes':'no');visit()};document.addEventListener('visibilitychange',visit);window.addEventListener('up-activity',e=>recordActivity(e.detail.kind,e.detail));window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===document.getElementById('rhythmFrame')?.contentWindow&&e.data?.type==='up-rhythm-complete')recordActivity('rhythm')});

let practiceEpoch=0,practiceStop=null,practiceBusy=false;
onAuthStateChanged(auth,u=>{const e=++practiceEpoch;practiceStop?.();practiceStop=null;window.accountPractice=null;if(!u||u.isAnonymous){try{window.setAccountDays?.(JSON.parse(localStorage.getItem('up-personal-days')||'[]'))}catch{}return}window.setAccountDays?.([],'계정 기록 연결 중');window.accountPractice=()=>window.setAccountDays?.([],'우리 밴드에서 먼저 연결해 주세요.');getDocFromServer(doc(db,'users',u.uid)).then(s=>{if(e!==practiceEpoch)return;const b=s.data()?.activeBand;if(!b)return;const ref=doc(db,'bands',b,'personalDays',u.uid),pr=doc(db,'bands',b,'profiles',u.uid);practiceStop=onSnapshot(ref,s=>{if(e!==practiceEpoch)return;window.setAccountDays?.((s.data()?.days||[]).filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)));},()=>{if(e===practiceEpoch)window.setAccountDays?.([],'계정 기록 연결 실패')});window.accountPractice=async k=>{if(practiceBusy||e!==practiceEpoch)return;practiceBusy=true;try{await runTransaction(db,async tx=>{const d=await tx.get(ref),p=await tx.get(pr);const days=new Set((d.data()?.days||[]).filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)));if(days.has(k))days.delete(k);else days.add(k);tx.set(ref,{days:[...days].sort()});if(p.exists())tx.update(pr,{level:[0,3,7,14,30,60,100].filter(n=>days.size>=n).length});});}catch{if(e===practiceEpoch)alert('연습 도장을 저장하지 못했어요. 연결을 확인해 주세요.')}finally{practiceBusy=false}};}).catch(()=>{if(e===practiceEpoch)window.setAccountDays?.([],'계정 연결 실패')})});
