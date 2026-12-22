'use strict';
const syncOrigin=window.FOURBEAT_API||'/api/board';
const isSupabase=/^https:\/\/[a-z0-9-]+\.supabase\.co\/functions\/v1\//.test(syncOrigin);
const boardKey='fourbeat.portable.board.v1:'+practiceId;
const boardService=isSupabase?'Supabase':'Fourbeat 云端';
const roundBatchLimit=4;
const migratingBoard=()=>!!boardPref.consent&&!!boardPref.endpoint&&boardPref.endpoint!==syncOrigin;
const sameService=()=>boardPref.endpoint===syncOrigin;
const pendingCount=()=>unsentSets().reduce((n,s)=>n+markCount(s.answers),0);
const trophyPath='<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2c0 3.7 2 5.4 5.3 5.4M17 5h4v2c0 3.7-2 5.4-5.3 5.4M12 14v4m-4 3h8m-6-3h4l2 3H8z"/>';
const boardLink=practiceHome+'?board=1';
let boardPref={};
try{boardPref=JSON.parse(localStorage.getItem(boardKey))||{}}catch{}
let clockDelta=0,boardScope='today',leaderData=null,boardPage=0,loadingList=false,posting=false,postError='',listError='',listID=0;
const cnDate=t=>new Date(t+28800000).toISOString().slice(0,10);
const boardNow=()=>Date.now()+clockDelta;
const boardDay=()=>cnDate(boardNow());
let activeDay=boardDay();
const currentPref=()=>sameService()&&boardPref.day===boardDay()?boardPref:{};
const canAuto=()=>onlineBoard&&boardPref.version===4&&boardPref.consent===true&&boardPref.endpoint===syncOrigin;
const optedIn=()=>canAuto()&&boardPref.day===boardDay();
function readParticipation(){
  try{boardPref=JSON.parse(localStorage.getItem(boardKey)||'{}')||{}}catch{boardPref={}}
  if(canAuto()&&boardPref.day!==boardDay()){
    boardPref.day=boardDay();boardPref.sentRounds={};boardPref.leaving=false;
    if(!persistBoard())boardPref.consent=false;
  }
}
let lastChecked=0,errorsInRow=0,afterTime=0;
const boardPollMs=60000,boardIdleMs=300000;
let boardActiveUntil=0,listFailures=0;
function noteBoardActivity(){
  if(view==='board'&&!document.hidden)boardActiveUntil=Date.now()+boardIdleMs;
}
function pollDue(){
  const now=Date.now();
  if(now>=boardActiveUntil||boardScope==='previous'&&leaderData&&!listError)return false;
  const delay=Math.min(boardIdleMs,boardPollMs*2**Math.min(3,listFailures));
  return now-lastChecked>=delay;
}
function retryLater(){
  afterTime=Date.now()+Math.min(120000,5000*2**Math.min(5,errorsInRow++));
}
function resetWait(){afterTime=0;errorsInRow=0}
function revive(force=false){
  if(!onlineBoard||posting||document.hidden||checkingBoard)return;
  if(!force&&Date.now()<afterTime)return;
  readParticipation();
  dayCheck();
  if(currentPref().leaving){postSets(true);return}
  if(optedIn()&&unsentSets().length)postSets();
  else if(view==='board'&&!loadingList&&!modal.open&&(force||pollDue()))fetchBoard();
}
const metricKeys=['listening','speaking','reading','writing'];
const boards=['overall',...metricKeys];
const metricName=m=>m==='overall'?'综合':cats[metricKeys.indexOf(m)][0];
let boardMetric='overall';
const overall=marks=>marks.every(x=>x!==null)?avg(marks):null;
const markCount=marks=>marks.filter(x=>x!==null).length;
function userAlias(){
  const choose=arr=>arr[Math.floor(Math.random()*arr.length)];
  return choose(['晨读','追风','薄荷','晴空','星光','海盐','云朵','北极','晚风','柚子','森林','琥珀'])+choose(['海豹','小鹿','水獭','小熊','团子','企鹅','小猫','小虎','松鼠','鲸鱼','雪豹','兔子'])+(10+Math.floor(Math.random()*90));
}
function deviceKey(){
  const a=crypto.getRandomValues(new Uint8Array(24));
  return Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');
}
function persistBoard(){
  try{localStorage.setItem(boardKey,JSON.stringify(boardPref));return true}catch{return false}
}
// Each ranked answer belongs to one complete run. Individual retries stay in history.
function isBoardRound(r,day){
  const items=ROUND_PLAN[r.g]?.[r.c];
  return items&&cnDate(r.date)===day&&Array.isArray(r.answer)&&
    r.answer.length===items.length&&items.every((_,i)=>r.answer[i]!=null)&&Number.isFinite(r.grade?.score);
}
function todaysSets(){
  const sets=ROUND_PLAN.map((_,i)=>({g:i,submitted:[null,null,null,null]})),day=boardDay();
  for(const r of state.rounds){
    if(!isBoardRound(r,day))continue;
    const high=sets[r.g].submitted[r.c];
    if(!high||r.grade.score>high.grade.score)sets[r.g].submitted[r.c]=r;
  }
  return sets.filter(r=>r.submitted.some(Boolean));
}
function dailyBest(group=null,day=boardDay(),extra=[]){
  const marks=[null,null,null,null];
  const include=(g,c,score)=>{
    if((group===null||group===g)&&Number.isFinite(score))marks[c]=Math.max(marks[c]??0,score);
  };
  for(const r of state.rounds)if(isBoardRound(r,day))include(r.g,r.c,r.grade.score);
  for(const row of extra)(row.marks||[]).forEach((score,i)=>include(row.g-1,i,score));
  return marks;
}
function unsentSets(){
  // Keep the opted-in identity, but never let a legacy single-item mark suppress a round.
  const sent=currentPref().sentRounds||{};
  return todaysSets().map(({g,submitted})=>({
    group:g+1,answers:submitted.map((r,c)=>r&&r.grade.score>(sent[sectionKey(g,c)]??-1)?r.answer:null)
  })).filter(s=>s.answers.some(a=>a!==null));
}
function rememberMarks(data){
  if(!optedIn()||data.day!==boardDay())return;
  readParticipation();if(!optedIn()||data.day!==boardPref.day)return;
  const sent={};
  for(const row of data.mine)row.marks.forEach((score,i)=>{if(score!==null)sent[sectionKey(row.g-1,i)]=score});
  if(JSON.stringify(sent)!==JSON.stringify(boardPref.sentRounds)){boardPref.sentRounds=sent;persistBoard()}
}
function playDaily(c){
  const same=boardScope==='same';
  if(c<0){openSkills();return}
  const g=same||!sectionDone(state.g,c)?state.g:ROUND_PLAN.findIndex((_,i)=>!sectionDone(i,c));
  state.skills=[c];
  goto(g<0?state.g:g,c);
  if(sectionDone(state.g,c))askRestart();
}
function boardButton(marks){
  if(posting)return btn('noop','同步中…','outline','disabled');
  if(currentPref().leaving)return btn('doLeave','重试退出','outline');
  if(!optedIn())return btn('joinBoard',migratingBoard()?'确认并续传':'开启自动上榜','primary');
  if(unsentSets().length&&optedIn())return btn('sendBoard','重试同步','primary');
  const c=boardMetric==='overall'?marks.findIndex(x=>x===null):metricKeys.indexOf(boardMetric);
  if(boardMetric==='overall'&&(c<0||!markCount(marks)))return btn('race-x','选择科目','primary');
  return btn('race-'+c,'练'+cats[c][0],'primary');
}
function rankAction(){
  const marks=dailyBest(),count=markCount(marks),total=overall(marks);
  const title='今日'+cats[state.c][0]+'最高 '+(marks[state.c]??'—')+' 分';
  const progress=total===null?'已完成 '+count+' / 4 科':'今日综合 '+total+' 分';
  if(!onlineBoard)return personalStrip(title,progress);
  let info=progress+' · '+(posting?'正在同步…':optedIn()?unsentSets().length?'等待同步':count?'已同步最高分':'整轮完成后同步':'完成一科即可上榜');
  let cta=btn('jump-'+metricKeys[state.c],'查看'+cats[state.c][0]+'榜','outline');
  if(!optedIn()||posting||unsentSets().length)cta=boardButton(marks);
  if(postError)info=optedIn()?'待同步 '+pendingCount()+' 轮 · 将自动重试':postError;
  if(migratingBoard())info='榜单服务已更新 · 确认后补传今天的最高分';
  if(currentPref().leaving)info='退出尚未完成，请重试。';
  return '<div class="rankStrip"><span class="miniCup">'+ico('cup',22)+'</span><div><b>'+title+'</b><p>'+esc(info)+'</p></div>'+cta+'</div>';
}
function updateStrip(){if($('#roundRank'))$('#roundRank').innerHTML=rankAction()}
function openJoin(){
  const marks=dailyBest(),n=markCount(marks);
  if(currentPref().leaving||posting)return;
  const nick=boardPref.alias||userAlias();
  dialog(migratingBoard()?'确认使用新榜单':'开启自动上榜',`<div class="joinForm">
    ${migratingBoard()?'<p class="moveNotice">榜单已切换至 '+boardService+'。确认后将用新身份重新提交今天的最佳作答，旧榜的名次不转移。此前的练习记录仍在本机。</p>':''}
    <p>今天已完成 <b>${n} 科</b>。${n===4?'四科综合 '+overall(marks)+' 分。':'补齐其余 '+(4-n)+' 科即可参加综合榜。'}</p>
    <div class="joinMarks">${marks.map((x,i)=>x===null?'':'<span>'+cats[i][0]+'最高 <b>'+x+'</b></span>').join('')}</div>
    <label for="boardName">公开昵称</label><div class="aliasField"><input id="boardName" maxlength="10" autocomplete="off" value="${esc(nick)}">${btn('randomAlias',ico('shuffle',17)+'换一个','outline')}</div>
    <span class="small">2–10 个汉字、字母、数字或下划线，不可为纯数字。建议使用化名。</span>
    <p class="joinNote">确认后，今天已完成的整轮成绩和今后每天完成的成绩都会自动同步。${isSupabase?'Fourbeat 通过 Supabase':'Fourbeat 云端服务'}临时接收各组各科最高分对应的整轮答案并重新评分，口语只发送转写，不上传录音。数据库不保存作答原文。请勿在回答中填写隐私信息。</p>
    <p class="joinNote">所有访客都能看到昵称、名次、分数和组数。云端只保留北京时间今天和昨天的榜单，过期后自动清理，不影响本机练习记录。你可以随时关闭自动上榜并撤下今日成绩。身份保存在当前浏览器。</p>
    <div role="alert" id="joinError"></div>
    <div class="joinChoices">${btn('close','暂不上榜','outline')}${btn('commitBoard','确认开启','primary')}</div></div>`);
}
async function acceptBoard(){
  const alias=$('#boardName').value.trim();
  if(!/^[\u3400-\u9fffA-Za-z0-9_]{2,10}$/u.test(alias)||/^\d+$/.test(alias)){
    $('#joinError').textContent='昵称格式有误，可以点“换一个”生成昵称。';return;
  }
  boardPref={alias,token:sameService()&&boardPref.token||deviceKey(),consent:true,version:4,endpoint:syncOrigin,day:boardDay(),sentRounds:{}};
  if(!persistBoard()){
    boardPref.consent=false;$('#joinError').textContent='浏览器当前无法保存上榜身份。请在允许本地存储的浏览器打开。';return;
  }
  resetWait();modal.close();boardScope='today';boardPage=0;
  const marks=dailyBest();
  boardMetric=overall(marks)!==null?'overall':!markCount(marks)?metricKeys[state.c]:metricKeys[marks[state.c]!==null?state.c:marks.findIndex(x=>x!==null)];
  view='board';noteBoardActivity();leaderData=null;boardAddress();
  if(!todaysSets().length){openBoard('today',boardMetric);toast('已开启自动上榜，完成一科后自动同步。');return}
  await postSets();
}
function leaveDialog(){
  dialog('关闭自动上榜',`<div class="joinForm"><p>立即停止后续自动提交。连接服务器成功后，撤下今天的公开昵称和成绩。昨日榜和本机记录保留，今天重新加入可恢复当天最高分。</p>
  <div class="joinChoices">${btn('close','取消','outline')}${btn('doLeave','确认关闭','primary')}</div></div>`);
}
let checkingBoard=false;
function syncStatus(){
  if(currentPref().leaving)return '已停传，等待联网撤下成绩';
  if(migratingBoard())return '仅浏览 · 尚未授权新服务';
  if(!optedIn())return '仅浏览 · 开启后自动同步成绩';
  const n=pendingCount();
  if(posting)return '正在同步 '+n+' 轮…';
  if(n)return '待同步 '+n+' 轮 · 当天自动重试';
  if(listError)return '榜单未刷新 · 暂无待传成绩';
  return todaysSets().length?'今日最高分已同步':'自动上榜已开启';
}
function syncNotice(){
  const message=postError||listError,leaving=currentPref().leaving;
  if(message||leaving){
    const heading=leaving?'撤榜尚未完成':postError?'成绩上传未完成':'榜单读取未完成';
    const saved=postError&&!leaving?(saving?' 本机记录已保留。':' 请保持页面打开。'):'';
    return '<div role="status" class="warnBoard statusBox"><div><b>'+heading+'</b><span>'+esc(message||'正在尝试撤下今日成绩。')+saved+'</span></div>'+btn('diagnoseBoard','检测连接','link')+'</div>';
  }
  if(migratingBoard())return '<div class="moveNotice">榜单服务已更新为 '+boardService+'。'+(pendingCount()?'今天有 '+pendingCount()+' 轮可补传，':'')+'请先确认使用新服务。</div>';
  return '';
}
function boardFailure(code,message){
  const err=new Error(message+'（'+code+'）');
  err.boardCode=code;
  return err;
}
function boardNetworkError(e,signal){
  if(e?.boardCode)return e;
  if(signal.aborted||e?.name==='AbortError')return boardFailure('T01','请求超时，请稍后重试。');
  if(navigator.onLine===false)return boardFailure('N00','设备显示离线，请检查网络。');
  return boardFailure('N01','没有收到可读取的响应，可能是网络或跨域访问受限。');
}
function httpProblem(status,body){
  const message={
    401:'榜单服务要求验证，请检查服务配置。',403:'榜单服务拒绝访问。',404:'榜单接口未找到，请更新页面。',
    409:'北京时间已跨日，请刷新今日榜。',413:'提交内容过长。',415:'请更新练习页面。',429:'访问频繁，请稍后再试。'
  }[status]||(status>=500?'榜单服务暂时不可用。':status===400&&typeof body?.error==='string'&&/[\u3400-\u9fff]/.test(body.error)?body.error.slice(0,70):'榜单服务未接受请求。');
  return boardFailure('H'+status,message);
}
async function apiBoard(payload){
  if(!onlineBoard)throw boardFailure('L00','本机版未启用公共榜单。');
  const abort=new AbortController(),tid=setTimeout(()=>abort.abort(),12500);
  try{
    const options={cache:'no-store',credentials:'omit',signal:abort.signal,redirect:'error'};
    if(payload)Object.assign(options,{
      method:'POST',headers:window.FOURBEAT_API?{'content-type':'text/plain;charset=UTF-8'}:{'content-type':'application/json','x-fourbeat':'daily'},body:JSON.stringify(payload)
    });
    const r=await fetch(syncOrigin,options);
    if(!r.ok&&r.status!==400&&r.status!==409)throw httpProblem(r.status);
    let data;
    try{data=await r.json()}catch(e){
      if(abort.signal.aborted||e?.name==='AbortError')throw e;
      if(!r.ok)throw httpProblem(r.status);
      throw boardFailure('R01','收到的不是榜单数据，可能打开了验证页。');
    }
    if(!r.ok){
      if(r.status===409&&Number.isFinite(data?.now))clockDelta=data.now-Date.now();
      throw httpProblem(r.status,data);
    }
    if(!Number.isFinite(data?.now)||Math.abs(data.now)>8640000000000000-28800000||data.today!==cnDate(data.now)||
      (payload&&(!Array.isArray(data.mine)||!Array.isArray(data.entries)||!Number.isSafeInteger(data.total)||typeof data.day!=='string')))
      throw boardFailure('R02','榜单数据不完整，请稍后重试。');
    clockDelta=data.now-Date.now();
    return data;
  }catch(e){throw boardNetworkError(e,abort.signal)}
  finally{clearTimeout(tid)}
}
const boardMessage=e=>e?.boardCode?e.message:'暂时无法处理榜单数据。（R03）';
async function checkPracticePage(){
  const abort=new AbortController(),tid=setTimeout(()=>abort.abort(),8500);
  try{
    const r=await fetch(practiceHome+'brand.svg?check='+Date.now(),{cache:'no-store',credentials:'omit',signal:abort.signal,redirect:'error'});
    if(!r.ok)throw httpProblem(r.status);
    if(!/<svg\b/i.test(await r.text()))throw boardFailure('R01','返回内容异常。');
  }catch(e){throw boardNetworkError(e,abort.signal)}
  finally{clearTimeout(tid)}
}
async function diagnoseBoard(){
  if(checkingBoard||!onlineBoard)return;
  checkingBoard=true;
  const names=['练习网站','榜单服务','公开榜单'];
  dialog('检测连接','<p class="checkInfo">'+boardService+' · 检测请求不含昵称、身份或作答。</p><div id="checkRows" aria-live="polite"></div><div id="checkEnd"></div>');
  const rows=$('#checkRows'),footer=$('#checkEnd'),results=names.map(()=>null);
  function paint(){
    rows.innerHTML=names.map((name,i)=>'<div class="checkRow"><b>'+name+'</b><span class="'+(results[i]?.error?'checkFail':'')+'">'+esc(results[i]?.error|| (results[i]?'正常':'检测中…'))+'</span></div>').join('');
  }
  paint();
  try{
    await Promise.all([checkPracticePage(),apiBoard(),apiBoard({version:4,action:'list',scope:0,metric:'listening',page:0})].map(async(task,i)=>{
      try{await task;results[i]={ok:true}}catch(e){results[i]={error:boardMessage(e)}}paint();
    }));
    const readOK=results[2].ok,frontOK=results[0].ok;
    const message=readOK?'公开榜单可读取。'+(optedIn()&&pendingCount()?'将自动重试上传，请以榜单中的“我”为准。':'读取成功不代表已经上榜。'):
      !frontOK?'请检查网络后重试，先别清除微信缓存。':results[1].ok?'服务可达，读取榜单未成功。请保留上方错误码。':'练习页可用，榜单服务未连通。请切换 Wi-Fi 或移动网络后再试，保留微信中的练习记录。';
    footer.innerHTML='<p class="checkInfo">'+esc(message)+'</p><div class="joinChoices">'+btn('diagnoseBoard','重新检测','outline')+btn('close','返回榜单','primary')+'</div>';
    if(readOK){
      checkingBoard=false;
      if(optedIn()&&pendingCount()||currentPref().leaving)revive(true);
      else if(view==='board'&&!posting)fetchBoard();
    }
  }finally{checkingBoard=false}
}
function listParams(){
  return {version:4,metric:boardMetric,scope:boardScope==='same'?state.g+1:0,previous:boardScope==='previous',page:boardPage};
}
async function fetchBoard(clear=false){
  if(!onlineBoard||posting)return;
  const seq=++listID;lastChecked=Date.now();
  if(clear)leaderData=null;
  loadingList=true;listError='';
  if(view==='board'&&!leaderData)drawBoard();
  try{
    const token=sameService()?boardPref.token:undefined;
    const data=await apiBoard({action:'list',token,...listParams()});
    if(seq!==listID)return;
    leaderData=data;
    if(token&&token===boardPref.token&&sameService()){
      rememberMarks(data);
      if(optedIn()&&!unsentSets().length){postError='';resetWait()}
    }
    lastChecked=Date.now();listFailures=0;
  }catch(e){if(seq===listID){listError=boardMessage(e);lastChecked=Date.now();listFailures++}}
  finally{if(seq===listID){loadingList=false;drawBoard();updateStrip()}}
}
async function postSets(hide=false){
  if(posting)return;
  readParticipation();
  if((hide&&!currentPref().leaving&&!optedIn())||(!hide&&!optedIn()))return;
  if(typeof boardPref.token!=='string')return;
  const sets=hide?[]:unsentSets().slice(0,roundBatchLimit),roundCount=state.rounds.length;
  if(!hide&&!sets.length){if(view==='board')fetchBoard();return}
  const token=boardPref.token,day=boardPref.day;
  if(hide){boardPref.consent=false;boardPref.leaving=true;persistBoard()}
  posting=true;postError='';listError='';loadingList=false;listID++;
  if(view==='board'){stopMedia();navbar();drawBoard()}
  updateStrip();
  try{
    const data=await apiBoard(hide?{action:'hide',day,token,version:4}:{action:'join',day,token,sets,alias:boardPref.alias,...listParams()});
    resetWait();lastChecked=Date.now();listFailures=0;readParticipation();
    if(boardPref.day!==day||boardPref.token!==token||(!hide&&!optedIn())||(hide&&optedIn()))return;
    if(hide){boardPref.sentRounds={};boardPref.leaving=false;persistBoard();toast('已关闭自动上榜，今日成绩已撤下。')}
    else rememberMarks(data);
    if(view==='board'&&boardScope!=='previous'&&data.scope===listParams().scope&&boardMetric===data.metric&&data.page===boardPage)leaderData=data;
    else leaderData=null;
    if(!hide&&data.me&&view==='board'&&leaderData===data)toast('已上榜 · '+metricName(data.metric)+'榜第 '+data.me.rank+' 名');
  }catch(e){postError=boardMessage(e);retryLater();if(hide&&boardPref.day===day&&boardPref.token===token&&!optedIn()){boardPref.leaving=true;persistBoard()}}
  finally{
    posting=false;drawBoard();updateStrip();
    if(view==='board'&&!postError&&!leaderData)fetchBoard();
  }
  // Drain queued packs after reconnecting, without looping if the server did not acknowledge a score.
  if(!postError&&!hide&&optedIn()&&(sets.length===roundBatchLimit||state.rounds.length>roundCount)){
    const next=unsentSets()[0];
    if(next&&(next.group!==sets[0].group||state.rounds.length>roundCount))return postSets();
  }
}
function boardAddress(){
  if(!webShare)return;
  try{window.history.replaceState(null,'',location.pathname+'?board=1&set='+(state.g+1)+'&metric='+boardMetric+'&scope='+boardScope)}catch{}
}
function openBoard(scope='today',metric=boardMetric,rollover=false){
  boardMetric=boards.includes(metric)?metric:'overall';
  boardScope=['today','same','previous'].includes(scope)?scope:'today';
  view='board';leaderData=null;boardPage=0;boardAddress();
  if(!rollover)noteBoardActivity();
  stopMedia();navbar();window.scrollTo(0,0);drawBoard();
  // Successful writes already return the requested leaderboard. Avoid a parallel read.
  if(onlineBoard&&!document.hidden&&Date.now()>=afterTime&&
     (currentPref().leaving||optedIn()&&unsentSets().length))postSets(!!currentPref().leaving);
  else fetchBoard(true);
}
function drawBoard(){
  if(view!=='board')return;
  main.innerHTML=boardScreen();
}
function trophy(){
  return `<svg class="heroCup" aria-hidden="true" viewBox="0 0 174 142" fill="none">
  <defs>
  <linearGradient id="cupEdge" x2="1" y2=".25"><stop stop-color="#f09a38"/><stop offset=".35" stop-color="#ffda80"/><stop offset=".7" stop-color="#ffb74f"/><stop offset="1" stop-color="#ed8037"/></linearGradient>
  <linearGradient id="cupMetal" x1="0" y1=".3" x2="1" y2=".7"><stop stop-color="#ffa245"/><stop offset=".29" stop-color="#ffe599"/><stop offset=".63" stop-color="#ffc35c"/><stop offset="1" stop-color="#ed8434"/></linearGradient>
  <linearGradient id="baseRed"><stop stop-color="#d43660"/><stop offset=".48" stop-color="#ff82a4"/><stop offset="1" stop-color="#d6295a"/></linearGradient></defs>
  <ellipse cx="89" cy="127" rx="56" ry="6" fill="#ed84a2" opacity=".26"/>
  <g stroke="url(#cupEdge)" stroke-width="9" stroke-linejoin="round"><path d="M54 34H30q0 42 36 42M123 34h23q0 42-38 42"/></g>
  <path d="M81 78v18q0 7-13 12v5h40v-5q-12-4-12-12V78z" fill="url(#cupEdge)"/>
  <path d="M49 24h78q0 65-39 65T49 24" fill="url(#cupMetal)"/>
  <rect x="45" y="19" width="86" height="11" rx="5.5" fill="url(#cupEdge)"/>
  <path d="M87 36l5.6 11.6 13.2 2-9.5 9 2.3 13L87 65.5l-11.7 6.1 2.2-13-9.2-9 13-2z" fill="#fff8df"/>
  <rect x="59" y="107" width="58" height="17" rx="6" fill="url(#baseRed)"/><rect x="53" y="121" width="70" height="6" rx="3" fill="#b72c52"/>
  <path d="M18 72l3.6 9 8.4 3-8.4 3-3.6 9-3-9-9-3 9-3zm129-70 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ef5789"/>
  <path d="M147 90l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffae49"/></svg>`;
}
function streakMessage(){
  const done=new Set(state.hist.map(r=>cnDate(r.date)));
  const now=boardNow(),current=done.has(cnDate(now));
  let cursor=now-(current?0:86400000),days=0;
  while(done.has(cnDate(cursor))){days++;cursor-=86400000}
  if(current)return '本机已连续打卡 '+days+' 天';
  if(days)return '今天再练一题，就能连续打卡 '+(days+1)+' 天';
  return '每天完成一题，点亮连续打卡';
}
function boardScreen(){
  if(!onlineBoard)return personalScreen();
  const d=leaderData,me=d?.me,prev=boardScope==='previous',same=boardScope==='same';
  const total=d?d.total:'–',day=d?.day||cnDate(boardNow()-(prev?86400000:0));
  const marks=dailyBest(same?state.g:null,day,d?.mine);
  const points=[overall(marks),...marks],count=markCount(marks),label=metricName(boardMetric);
  const displayName=me?esc(me.alias):'';
  const skill=metricKeys.indexOf(boardMetric),size=ROUND_PLAN[state.g][skill]?.length;
  let heroTitle=prev?'昨日'+label+'榜':same?'第 '+pad(state.g+1)+' 组 · '+label+'榜':'今日'+label+'榜';
  if(me)heroTitle=displayName+' · '+label+'榜第 '+me.rank+' 名';
  const nextMsg=me?(prev?'昨日':same?'本组':'今日')+label+' '+me.score+' 分 · 同分并列':
    prev?'查看上一天的最终排名':boardMetric==='overall'?
    (count===4?'四科已完成，综合 '+points[0]+' 分。':count?'已完成 '+count+' / 4 科，再完成'+cats.filter((_,i)=>marks[i]===null).map(x=>x[0]).join('、')+'即可上综合榜。':
    '听力、阅读各 6 题，口语、写作各 3 题。完成任一科即可参加单科榜。'):
    (marks[skill]!==null?label+'最高 '+marks[skill]+' 分。':'做完 '+size+' 道'+label+'题，以整轮平均分上榜。');
  const metricTabs=boards.map((m,i)=>btn('metric-'+m,'<span>'+metricName(m)+'</span><b>'+(points[i]??'—')+'</b>','metricTab','aria-pressed="'+(boardMetric===m)+'" aria-label="'+metricName(m)+'榜"')).join('');
  let motivation=streakMessage();
  if(me&&!prev&&me.rank>1&&d.page===0&&me.rank<=31){
    const higher=d.entries.filter(x=>x.score>me.score).pop();
    if(higher&&!same)motivation+=' · 再提高 '+(higher.score-me.score)+' 分可追平第 '+higher.rank+' 名';
  }
  const nav=[['today','今日'],['same','同组'],['previous','昨日']].map(([a,t])=>btn('scope-'+a,t,boardScope===a?'chosen':'','aria-pressed="'+(boardScope===a)+'"')).join('');
  const bar=prev?btn('scope-today','回到今天','outline'):boardButton(marks);
  let rows='';
  if(!d)rows=listError||postError&&!loadingList?'<div class="quiet">暂时无法读取其他人的成绩。<br>上方分数来自本机记录。</div>':'<div role="status" class="quiet">'+(posting?'正在复核成绩…':'正在读取榜单…')+'</div>';
  else if(!d.total)rows='<div class="noLeaders">'+ico('cup',31)+'<h3>'+(prev?'昨天没有人参加':'等待第一位上榜的同学')+'</h3><p>'+(prev?'今天再来试试吧。':boardMetric==='overall'?(same?'完成本组四科，和好友比较综合成绩。':'可以分时段、跨题组完成四科。'):'完成一轮'+label+'练习，邀请朋友一起比成绩。')+'</p></div>';
  else{
    const items=d.entries.map(r=>`<tr class="${r.self?'myRow':''}"><td><span class="place p${r.rank<4?r.rank:0}">${r.rank}</span></td><td><strong>${esc(r.alias)}</strong>${r.self?'<span class="selfTag">我</span>':''}</td>${same?'':'<td>'+r.count+' 组</td>'}<td><strong class="pointsVal">${r.score}</strong></td></tr>`).join('');
    rows=`<table class="ranking"><thead><tr><th>排名</th><th>昵称</th>${same?'':'<th>计分组数</th>'}<th>${boardMetric==='overall'?'综合分':'最高分'}</th></tr></thead><tbody>${items}</tbody></table>`;
    if(d.total>30)rows+='<div class="rankPager">'+btn('backPage','上一页','outline',boardPage?'':'disabled')+'<span>第 '+(boardPage+1)+' / '+Math.ceil(d.total/30)+' 页</span>'+btn('nextPage','下一页','outline',(boardPage+1)*30>=d.total?'disabled':'')+'</div>';
  }
  return `<section class="boardPane">
  <div class="topic"><div><h1>每日榜单</h1><span class="boardDate">${day.replace(/-/g,'.')} · 北京时间 00:00 换榜</span></div>
  ${btn('rulesBoard',ico('circle',17)+'上榜规则','outline ruleBtn')}</div>
  <div class="boardHero"><div><h2>${heroTitle}</h2><p>${nextMsg}</p><div class="heroBtns">${bar}${same?btn('shareOne','邀请同组好友','link'):btn('shareRank','分享榜单','link')}</div></div>${trophy()}</div>
  ${syncNotice()}
  ${prev?'':'<div class="streak">'+ico('spark',17)+'<span>'+esc(motivation)+'</span>'+(markCount(dailyBest())?btn('scoreCard','生成打卡图','link makeCard'):'')+'</div>'}
  <div class="syncLine"><span class="syncDot ${listError||postError||currentPref().leaving?'syncWarn':optedIn()?'syncOn':''}"></span><span role="status">${esc(syncStatus())}</span>${optedIn()?btn('leaveBoard','关闭自动上榜','link',posting?'disabled':''):''}</div>
  <div class="card ranks">
   <div class="rankControls"><div class="modeTabs">${nav}</div>${btn('refreshBoard',ico('redo',17)+'<span>刷新</span>','plain refresh','aria-label="刷新榜单" '+(loadingList||posting?'disabled':''))}</div>
   <div class="metricHead"><span>${prev?'昨日':same?'本组':'今日'}个人最高分</span><span>${same?'仅比较本组':prev?'按昨日最高分':'四科最高分取平均'}</span></div>
   <div class="metricGrid" role="group" aria-label="选择榜单">${metricTabs}</div>
   <div class="rankMeta"><span><b>${label}榜</b> · ${total} 人参与</span><span>${prev?'已结榜':same?'第 '+pad(state.g+1)+' 组':loadingList?'更新中…':'同分并列'}</span></div>
   ${listError&&d?'<p class="small">当前显示上次读取的结果。</p>':''}
   ${rows}
   <div class="rankNotes">${btn('diagnoseBoard','检测连接','link')}${prev?'<span>仅供自测</span>':''}${prev?'':btn('relay','群接龙备用','link')}</div>
  </div></section>`;
}

function explainRanks(){
  dialog('每日榜单规则',`
    <h3>完成一科就能上榜</h3>
    <p>听力、阅读每轮各 6 题，口语、写作每轮各 3 题。任选一科或多科，同一题组中每做完一科，就按这轮各题首次得分的平均值计分，四舍五入到整数。例如阅读 4 题满分、2 题零分，这轮得 67 分。</p>
    <p>单题重做只用于巩固，不能替换原分。想提高成绩，可以换组或重做整轮。每天提交一题就能在本机打卡。旧版单题记录仍可在本机查看，不计入新榜。</p>
    <h3>每天按北京时间 00:00 换榜</h3>
    <p>首次开启自动上榜并确认昵称后，本浏览器每天同步已完成的单科成绩。当天可以分时段练习，跨日后未完成的科目需重新做完一轮。上榜日期以服务器时间为准。</p>
    <p>各单科榜取当日所有完整轮次中的最高分，0 分也算完成，同分并列。综合榜取当天四科最高分的平均值，四舍五入到整数。四科可以来自不同题组。比如听力 83、口语 82、阅读 67、写作 90，综合为 81 分。</p>
    <p>“同组”只比较当前题组的当日最高分，综合分也仅统计这一组。上方分数格显示个人成绩，点击切换公开榜单。题型和难度不同，练习分不代表正式考试成绩。</p>
    <h3>隐私与设备</h3>
    <p>上榜时服务器会复核选择、文本和口语转写，只保存匿名身份标记、昵称、日期、组号、分数与上榜状态等信息，不保存答案或录音。今日榜和昨日榜公开可见。关闭自动上榜会停传并在联网后撤下今日成绩。</p>
    <p>云端按北京时间保留今天和昨天两个自然日的榜单，更早的成绩自动清理，不影响本机练习记录。免登录身份保存在当前浏览器。更换设备或清除数据后可能无法管理此前的名次。</p>
    <h3>刷新与补传</h3>
    <p>完成一科后立即更新自己的成绩。查看今日榜或同组榜时，页面在前台约每分钟刷新一次。连续 5 分钟没有操作会暂停刷新，回到页面或继续操作后恢复。昨日榜已结榜，可手动刷新。断网后保留本机记录，当天恢复连接并打开练习页面后自动补传。</p>`);
}
function shareRanking(){
  const link=boardLink+'&metric='+boardMetric+'&scope='+boardScope;
  dialog('与好友一起练',`${linkPoster(link,(boardScope==='previous'?'昨日':'今日')+metricName(boardMetric)+'榜','任选一科 · 每天挑战最高分')}<p class="wechatGuide">${shareGuide('打开'+metricName(boardMetric)+'榜')}</p>
  <div class="boardLinkRow" id="sharebox"><input id="shareurl" aria-label="每日榜单链接" value="${esc(link)}" readonly>${btn('copyShare','复制链接','primary','id="copyLink"')}</div>
  <p class="privacyLine" id="sharestatus" role="status">仅分享公开榜单，不携带你的作答或设备身份。</p>`);
  modal.classList.add('sharing');
  $('#shareurl').onclick=e=>e.target.select();
}
function boardEvents(act,n){
  if(!onlineBoard&&act==='jump'){openBoard();return true}
  if(act==='board'){openBoard('today',state.skills.length===1?metricKeys[state.skills[0]]:'overall');return true}
  if(act==='metric'){openBoard(boardScope,n);return true}
  if(act==='jump'){openBoard('today',n);return true}
  if(act==='scope'){openBoard(n);return true}
  if(act==='refreshBoard'){noteBoardActivity();revive(true);return true}
  if(act==='diagnoseBoard'){diagnoseBoard();return true}
  if(act==='nextPage'||act==='backPage'){boardPage+=act==='nextPage'?1:-1;fetchBoard(true);return true}
  if(act==='joinBoard'){openJoin();return true}
  if(act==='commitBoard'){acceptBoard();return true}
  if(act==='randomAlias'){$('#boardName').value=userAlias();return true}
  if(act==='race'){playDaily(n==='x'?-1:+n);return true}
  if(act==='leaveBoard'){leaveDialog();return true}
  if(act==='doLeave'){if(modal.open)modal.close();boardScope='today';boardPage=0;leaderData=null;if(view==='board')boardAddress();postSets(true);return true}
  if(act==='sendBoard'){postSets();return true}
  if(act==='rulesBoard'){explainRanks();return true}
  if(act==='shareRank'){shareRanking();return true}
  return false;
}
function dayCheck(){
  if(activeDay===boardDay())return;
  activeDay=boardDay();readParticipation();resetWait();listError='';postError='';leaderData=null;
  if($('#boardName')&&modal.open)modal.close();
  if(view==='board')openBoard('today',boardMetric,true);
  else if(view==='history')render(false);
  else if(view==='summary'||view==='practice'){
    // A submission can reach this point just before the first timer tick of the new day.
    if(view==='practice'&&result())return;
    // An answered screen has no submit button. Leave live text, composition and recording intact.
    if(!rec&&(view==='summary'||!$('#submit')))goto(state.g,state.c);
    else toast('已换榜。当前作答会保留，今天需重新做完一轮。');
  }
}
function boardAfterSubmit(){
  if(!onlineBoard)return;readParticipation();dayCheck();
  if(optedIn()&&unsentSets().length&&!posting)postSets();
}
function setupBoard(){
  icons.cup=trophyPath;
  if(onlineBoard)readParticipation();
  const params=new URLSearchParams(location.search);
  if(params.get('board')==='1')openBoard(params.get('scope'),params.get('metric'));
  else render();
  if(!onlineBoard){
    setInterval(()=>{if(!document.hidden)dayCheck()},5000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)dayCheck()});
    return;
  }
  // The server clock comes back with every list, join and hide response.
  if(view!=='board')revive();
  window.addEventListener('storage',event=>{
    if(event.key!==boardKey&&event.key!==null)return;
    readParticipation();postError='';resetWait();updateStrip();if(!posting&&view==='board')fetchBoard();
  });
  for(const event of ['pointerdown','touchstart','keydown','wheel','click'])
    document.addEventListener(event,noteBoardActivity,{passive:true,capture:true});
  function resumeBoard(){
    if(document.hidden)return;
    noteBoardActivity();dayCheck();
    // Uploads and withdrawals resume immediately. A fresh list can be reused
    // when WebKit delivers both pageshow and visibilitychange on the same return.
    revive(!!(currentPref().leaving||optedIn()&&unsentSets().length||listError||!leaderData));
  }
  window.addEventListener('online',resumeBoard);
  window.addEventListener('pageshow',event=>{if(event.persisted)resumeBoard()});
  document.addEventListener('visibilitychange',resumeBoard);
  setInterval(()=>{if(!document.hidden){dayCheck();revive()}},5000);
}
