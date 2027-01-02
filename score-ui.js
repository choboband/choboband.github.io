'use strict';
const $=id=>document.getElementById(id);
const labels={bass:'베이스',guitar:'일렉기타',drums:'드럼',keys:'건반'};
const drumLanes={crash:'CR',ride:'RD',hihat:'HH',tomHigh:'HT',tomMid:'MT',snare:'SD',tomFloor:'FT',kick:'BD',pedal:'HP'};
const isTab=s=>s.instrument==='bass'||s.instrument==='guitar';
const idOK=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
const textOK=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const clone=v=>JSON.parse(JSON.stringify(v));
function validate(s){
 const fail=x=>{throw Error(x)};
 if(!s||!Object.hasOwn(labels,s.instrument)||!textOK(s.title,100)||!textOK(s.artist,100)||s.ticksPerQuarter!==960||s.meter?.beats!==4||s.meter?.beatType!==4||!Number.isFinite(s.bpm)||s.bpm<60||s.bpm>150)fail('4/4 · 960 ticks · 60~150 BPM · 베이스/기타/드럼/건반 JSON 필요');
 const n=s.instrument==='bass'?4:6;
 if(isTab(s)&&(!Array.isArray(s.tuning?.strings)||s.tuning.strings.length!==n||s.tuning.strings.some((v,i)=>!v||v.number!==i+1||!textOK(v.label,8)||!Number.isInteger(v.midi)||v.midi<0||v.midi>127)))fail('현 번호/조율 오류');
 if(s.instrument==='drums'&&(!Array.isArray(s.lanes)||!s.lanes.length||s.lanes.length>9||new Set(s.lanes).size!==s.lanes.length||s.lanes.some(x=>!Object.hasOwn(drumLanes,x))))fail('드럼 타격 레인 오류');
 if(!s.swing||typeof s.swing.enabled!=='boolean'||(s.swing.enabled&&(!Array.isArray(s.swing.ratio)||s.swing.ratio.length!==2||s.swing.ratio.some(x=>!Number.isFinite(x)||x<=0))))fail('스윙 정보 오류');
 if(!Array.isArray(s.measures)||!s.measures.length||s.measures.length>300||!Array.isArray(s.sections)||!Array.isArray(s.connections)||!Array.isArray(s.reviewItems)||!Array.isArray(s.repeatMap))fail('필수 데이터 누락');
 const ids=new Map(),bars=new Set(),notation={eighth:480,quarter:960,half:1920,dottedHalf:2880,whole:3840,tripletEighth:320};
 for(const [i,m] of s.measures.entries()){
  if(!m||!idOK(m.id)||bars.has(m.id)||m.number!==i+1||!Array.isArray(m.events)||!m.events.length||m.events.length>12)fail('마디 오류');bars.add(m.id);let w=0,p=0;
  for(const [j,e] of m.events.entries()){
   if(!e||!idOK(e.id)||ids.has(e.id)||e.startTick!==w||e.playStartTick!==p||!Object.hasOwn(notation,e.notation)||e.durationTicks!==notation[e.notation]||!Number.isInteger(e.playDurationTicks)||e.playDurationTicks<=0||![true,false,null].includes(e.attack)||!['note','muted','rest'].includes(e.kind)||!Array.isArray(e.notes))fail('음표 오류: '+m.id);
   ids.set(e.id,e);w+=e.durationTicks;p+=e.playDurationTicks;
   if(e.kind==='rest'){if(e.notes.length||e.attack!==false)fail('쉼표 오류');}
   else if(isTab(s)){const seen=new Set();if(!e.notes.length||e.notes.length>(n===4?1:6))fail('동시음 개수 오류');for(const a of e.notes){if(!a||!Number.isInteger(a.string)||a.string<1||a.string>n||seen.has(a.string)||(e.kind==='muted'?a.fret!==null:(!Number.isInteger(a.fret)||a.fret<0||a.fret>24)))fail('TAB 오류');seen.add(a.string)}}
   else if(s.instrument==='drums'){const seen=new Set();if(e.kind!=='note'||!e.notes.length||e.notes.length>s.lanes.length||e.tieStart||e.tieContinuation)fail('드럼 타격 오류');for(const a of e.notes){if(!a||!s.lanes.includes(a.lane)||seen.has(a.lane))fail('드럼 레인 오류');seen.add(a.lane)}}
   else {const seen=new Set();if(e.kind!=='note'||!e.notes.length||e.notes.length>10)fail('건반 동시음 오류');for(const a of e.notes){if(!a||!['L','R'].includes(a.hand)||!Number.isInteger(a.midi)||a.midi<21||a.midi>108||seen.has(a.midi))fail('건반 음높이/손 오류');seen.add(a.midi)}if(['L','R'].some(h=>e.notes.filter(n=>n.hand===h).length>5))fail('한 손에 최대 5개 음 지원')}
   if(e.tieContinuation&&e.attack!==false)fail('붙임줄 후속 음은 타격 제외');
   if(e.notation==='tripletEighth'){const q=e.tuplet;if(!q||q.actual!==3||q.normal!==2||![1,2,3].includes(q.index)||e.playDurationTicks!==320||[0,1,2].some(k=>m.events[j-q.index+1+k]?.tuplet?.index!==k+1))fail('셋잇단음표 오류');}else if(e.tuplet)fail('지원하지 않는 셋잇단음표');
   if(e.reviewIds!=null&&(!Array.isArray(e.reviewIds)||e.reviewIds.some(x=>!idOK(x))))fail('검수 ID 오류');
  }if(w!==3840||p!==3840)fail('마디 길이 오류');
 }
 if(!s.sections.length||s.sections.some(x=>!x||!idOK(x.id)||['all','custom'].includes(x.id)||!Array.isArray(x.measureIds)||!x.measureIds.length)||JSON.stringify(s.sections.flatMap(x=>x.measureIds))!==JSON.stringify([...bars])||new Set(s.sections.map(x=>x.id)).size!==s.sections.length)fail('구간 오류');
 if(!isTab(s)&&s.connections.length)fail('드럼/건반 연결 주법은 아직 지원하지 않아요');
 for(const c of s.connections)if(!c||!ids.has(c.from)||!ids.has(c.to)||!ids.get(c.from).notes.length||!ids.get(c.to).notes.length)fail('연결 오류');
 for(const q of s.reviewItems)if(!q||!idOK(q.id)||!textOK(q.description,2000)||!Array.isArray(q.eventIds)||q.eventIds.some(x=>!ids.has(x)))fail('검수 항목 오류');
 let last=-1;for(const x of s.repeatMap){if(!x)fail('반복 오류');const a=[...bars].indexOf(x.from),b=[...bars].indexOf(x.to);if(a<=last||b<a||!Number.isInteger(x.previewCount)||x.previewCount<2||x.previewCount>4)fail('반복 오류');last=b;}
 if(new TextEncoder().encode(JSON.stringify(s)).length>700000)fail('악보 용량은 700KB 이하로 등록하세요');return s;
}
window.scoreValidate=validate;
let localScore=null,localPlaying=false,localGeneration=0;
let rows=[],draft=null,editing=null,baseline=null,cloud=null,owner=false,busy=false,ready=false,epoch=0;
function msg(s){$('msg').textContent=s}
function controls(){ $('admin').hidden=!owner||!ready;for(const k of ['file','title','artist','preview','save','cancel','export'])$(k).disabled=busy||!owner||!ready; }
function reset(){draft=null;editing=null;baseline=null;for(const k of ['title','artist','file','instrumentName'])$(k).value='';$('info').textContent='';}
function back(){localPlaying=false;recordSession=null;$('player').removeAttribute('srcdoc');$('player').hidden=$('back').hidden=$('recordLink').hidden=true;$('home').hidden=false;}
function clear(){clearRecordScope();epoch++;cloud=null;owner=ready=busy=false;rows=[];reset();if(!localPlaying)back();$('editor').hidden=true;msg('');controls();render();}
window.scoreClear=clear;
window.scoreConnect=(api,isOwner)=>{cloud=api;owner=isOwner;controls()};
window.scoreRows=next=>{rows=next;ready=true;if(recordSession&&!rows.some(r=>r.id===recordSession.id&&r.payload===recordSession.payload)){back();msg('열려 있던 악보가 변경되거나 삭제되어 목록으로 돌아왔어요. 최신 악보를 선택하세요.')}controls();render();renderRecords()};
window.scoreSuspend=()=>{clearRecordScope(false);epoch++;ready=false;busy=false;rows=[];reset();if(!localPlaying)back();$('editor').hidden=true;msg('');controls();render()};
function button(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b}
function render(){const root=$('list');root.replaceChildren();if(!ready){root.textContent='서버에서 밴드 권한과 악보를 확인해야 합니다.';return}const filter=$('filter').value,q=$('search').value.trim().toLocaleLowerCase();const found=rows.filter(r=>(filter==='all'||filter===r.score.instrument)&&(!q||(r.score.title+' '+r.score.artist).toLocaleLowerCase().includes(q))).sort((a,b)=>a.score.title.localeCompare(b.score.title,'ko')||a.score.instrument.localeCompare(b.score.instrument));
 for(const r of found){const d=document.createElement('section'),h=document.createElement('strong');h.textContent=r.score.title+' · '+r.score.artist+' · '+labels[r.score.instrument];d.append(h,document.createElement('br'),document.createTextNode(r.score.bpm+' BPM / '+r.score.measures.length+'마디 / 원본 대조 필요'),document.createElement('br'),button('연습',()=>play(r.score,r.id)));if(owner&&!$('editor').hidden){d.append(button('수정',()=>{if(!busy)load(r.score,r)}),button('삭제',async()=>{if(!busy&&confirm('이 악보를 삭제할까요?')){if(await persist({id:r.id,before:r.payload,next:null}))reset()}}));}root.append(d)}if(!found.length)root.textContent=rows.length?'검색 조건에 맞는 악보가 없습니다.':'등록된 악보가 없습니다.';}
function load(s,r=null){draft=clone(validate(s));editing=r?.id??null;baseline=r?.payload??null;$('title').value=s.title;$('artist').value=s.artist;$('instrumentName').value=labels[s.instrument];$('info').textContent=s.measures.length+'마디 · '+s.bpm+' BPM · 구조 검사 통과 (원본 대조 별도)';}
function current(){if(!draft)throw Error('JSON을 먼저 선택하세요');const s=clone(draft);s.title=$('title').value.trim();s.artist=$('artist').value.trim();s.status='reviewRequired';return validate(s)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function play(s,id=null,local=false){if(!ready&&!local)return;validate(s);localPlaying=local;const token=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');recordSession=id?{id,instrument:s.instrument,last:0,scope:recordScope,token,payload:rows.find(r=>r.id===id)?.payload}:null;const parts={__TITLE__:esc(s.title)+' · '+labels[s.instrument],__TEMPO__:'4/4 · '+(s.swing.enabled?'Swing '+esc(s.swing.ratio.join(':'))+' · ':'')+'원곡 '+s.bpm+' BPM',__SCORE__:JSON.stringify(s).replace(/</g,'\\u003c'),__RECORD_TOKEN__:JSON.stringify(token)};const doc=TEMPLATE.replace(/__TITLE__|__TEMPO__|__SCORE__|__RECORD_TOKEN__/g,k=>parts[k]);$('home').hidden=true;$('back').hidden=$('player').hidden=$('recordLink').hidden=false;$('player').srcdoc=doc;}
async function persist(change){if(!owner||!cloud||!ready||busy)return false;const token=epoch,api=cloud;busy=true;controls();try{await api.persist(change);if(token!==epoch)return false;msg('공동 저장 완료');return true}catch(e){if(token===epoch)msg('저장 실패: '+e.message);return false}finally{if(token===epoch){busy=false;controls();render()}}}
$('back').onclick=back;$('filter').onchange=render;$('search').oninput=render;$('admin').onclick=()=>{if(owner&&ready){$('editor').hidden=false;render()}};$('member').onclick=()=>{if(!busy){$('editor').hidden=true;reset();render()}};$('cancel').onclick=reset;
$('file').onchange=async()=>{const token=epoch;try{const f=$('file').files[0];if(!owner||!ready||!f||f.size>2000000)throw Error('2MB 이하 JSON 필요');const s=JSON.parse(await f.text());if(token!==epoch||!owner||!ready)return;load(s);msg('JSON 읽기 완료')}catch(e){if(token===epoch){reset();msg(e.message)}}};
$('preview').onclick=()=>{try{play(current())}catch(e){msg(e.message)}};
$('export').onclick=()=>{try{const s=current(),a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));a.href=u;a.download='SCORE_'+s.instrument+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch(e){msg(e.message)}};
$('save').onclick=async()=>{try{const s=current(),id=editing||crypto.randomUUID();if(rows.some(r=>r.id!==id&&r.score.title===s.title&&r.score.artist===s.artist&&r.score.instrument===s.instrument))throw Error('동일 곡/악기가 등록돼 있습니다. 수정 메뉴를 이용하세요.');if(await persist({id,before:baseline,next:s})){reset();msg('공동 저장 완료')}}catch(e){msg(e.message)}};
// RC3: personal completion summaries only, opt-in per verified session. No score payload or title in storage.
let recordScope=null,recordSession=null,recordMemory=false,localHistory=new Map();
function clearRecordScope(drop=true){if(drop)recordScope=null;recordSession=null;$('recordConsent').checked=false;$('personalRecords').hidden=true;$('personalList').replaceChildren();$('personalStatus').textContent='';}
window.scoreRecordScope=(uid,band,memory=false)=>{clearRecordScope();recordMemory=memory;recordScope='choboband:v10:practice:'+encodeURIComponent(uid)+':'+encodeURIComponent(band);renderRecords()};
function readRecords(){if(!recordScope)return [];try{const raw=recordMemory?localHistory.get(recordScope):localStorage.getItem(recordScope);const arr=JSON.parse(raw||'[]');return Array.isArray(arr)?arr.filter(validRecord).slice(0,100):[]}catch{return []}}
function validRecord(r){return r&&typeof r.id==='string'&&r.id.length<=100&&Object.hasOwn(labels,r.instrument)&&['tap','listen'].includes(r.mode)&&Number.isFinite(r.at)&&r.at>0&&r.at<=8640000000000000&&Number.isInteger(r.seconds)&&r.seconds>0&&r.seconds<=14400&&Number.isFinite(r.bpm)&&r.bpm>=30&&r.bpm<=150&&(r.rate===null||(Number.isInteger(r.rate)&&r.rate>=0&&r.rate<=100))&&(r.mode!=='listen'||r.rate===null)}
function writeRecords(a){if(recordMemory)localHistory.set(recordScope,JSON.stringify(a));else localStorage.setItem(recordScope,JSON.stringify(a))}
function renderRecords(){const box=$('personalRecords');box.hidden=!ready||!recordScope;if(box.hidden)return;const root=$('personalList');root.replaceChildren();const a=readRecords();for(const r of a){const d=document.createElement('p'),row=rows.find(x=>x.id===r.id);d.textContent=new Date(r.at).toLocaleString('ko-KR')+' · '+(row?.score.title||'곡 정보 없음')+' · '+labels[r.instrument]+' · '+(r.mode==='tap'?'리듬':'악기')+' · '+r.bpm+' BPM · '+Math.floor(r.seconds/60)+'분 '+r.seconds%60+'초'+(r.rate===null?'':' · 정확 '+r.rate+'%');root.append(d)}if(!a.length)root.textContent='저장된 완료 기록 없음';}
$('clearPersonal').onclick=()=>{if(!ready||!recordScope||!confirm('이 계정/밴드의 기기 내 연습 기록을 모두 삭제할까요?'))return;try{if(recordMemory)localHistory.delete(recordScope);else localStorage.removeItem(recordScope);renderRecords();$('personalStatus').textContent='기록을 삭제했어요.'}catch{$('personalStatus').textContent='기기 저장소를 사용할 수 없어요.'}};
window.addEventListener('message',e=>{const d=e.data,s=recordSession;if(!s||!ready||!recordScope||s.scope!==recordScope||e.source!==$('player').contentWindow||e.origin!=='null'||!d||d.type!=='chobo-complete-v10'||d.token!==s.token||!Number.isSafeInteger(d.seq)||d.seq<=s.last)return; s.last=d.seq;if(!$('recordConsent').checked)return;const r={id:s.id,instrument:s.instrument,at:Date.now(),mode:d.mode,seconds:d.seconds,bpm:d.bpm,rate:d.rate};if(!validRecord(r))return;try{writeRecords([r,...readRecords()].slice(0,100));renderRecords();$('personalStatus').textContent='완료 기록 저장됨 · 이 기기에서만'}catch{$('personalStatus').textContent='기기 저장 실패 · 연습은 완료됐어요.'}});
controls();render();

$('localFile').onchange=async()=>{const ticket=++localGeneration;localScore=null;$('localPlay').disabled=true;try{const f=$('localFile').files[0];if(!f||f.size>2000000)throw Error('2MB 이하 JSON 파일을 선택하세요');const s=validate(JSON.parse(await f.text()));if(ticket!==localGeneration)return;localScore=s;$('localInfo').textContent=s.title+' · '+labels[s.instrument]+' · '+s.measures.length+'마디 · '+s.bpm+' BPM · 원본 대조 필요';$('localPlay').disabled=false;}catch(e){if(ticket===localGeneration)$('localInfo').textContent='악보 열기 실패: '+e.message;}};
$('localPlay').onclick=()=>{if(localScore)try{play(localScore,null,true)}catch(e){$('localInfo').textContent=e.message}};
$('localClear').onclick=()=>{localGeneration++;localScore=null;$('localFile').value='';$('localInfo').textContent='';$('localPlay').disabled=true;};
