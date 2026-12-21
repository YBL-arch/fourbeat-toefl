'use strict';
const boardKey='fourbeat.portable.board.v1:'+practiceId;
const trophyPath='<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2c0 3.7 2 5.4 5.3 5.4M17 5h4v2c0 3.7-2 5.4-5.3 5.4M12 14v4m-4 3h8m-6-3h4l2 3H8z"/>';
const boardLink=practiceHome+'?board=1';
let boardPref={};
try{boardPref=JSON.parse(localStorage.getItem(boardKey))||{}}catch{}
let clockDelta=0,boardScope='today',leaderData=null,boardPage=0,loadingList=false,posting=false,postError='',listError='',listID=0;
const cnDate=t=>new Date(t+28800000).toISOString().slice(0,10);
const boardNow=()=>Date.now()+clockDelta;
const boardDay=()=>cnDate(boardNow());
let activeDay=boardDay();
const currentPref=()=>boardPref.day===boardDay()?boardPref:{};
const optedIn=()=>onlineBoard&&currentPref().version===3&&!!currentPref().consent;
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
function todaysSets(){
  const sets=bank.map((_,i)=>({g:i,submitted:[null,null,null,null]})),day=boardDay();
  for(const r of state.hist){
    if(cnDate(r.date)!==day||!sets[r.g])continue;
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
  for(const r of state.hist)if(cnDate(r.date)===day)include(r.g,r.c,r.grade.score);
  for(const row of extra)(row.marks||[]).forEach((score,i)=>include(row.g-1,i,score));
  return marks;
}
function unsentSets(){
  const sent=currentPref().sent||{};
  return todaysSets().map(({g,submitted})=>({
    group:g+1,answers:submitted.map((r,c)=>r&&r.grade.score>(sent[key(g,c)]??-1)?r.answer:null)
  })).filter(s=>s.answers.some(a=>a!==null));
}
function rememberMarks(data){
  if(!optedIn()||data.day!==boardDay())return;
  const sent={};
  for(const row of data.mine)row.marks.forEach((score,i)=>{if(score!==null)sent[key(row.g-1,i)]=score});
  if(JSON.stringify(sent)!==JSON.stringify(boardPref.sent)){boardPref.sent=sent;persistBoard()}
}
function playDaily(c){
  const same=boardScope==='same';
  if(c<0){openSkills();return}
  const g=same||!result(state.g,c)?state.g:bank.findIndex((_,i)=>!result(i,c));
  state.skills=[c];
  goto(g<0?state.g:g,c);
  if(result())retry();
}
function boardButton(marks){
  if(posting)return btn('noop','同步中…','outline','disabled');
  if(currentPref().leaving)return btn('doLeave','重试退出','outline');
  if(todaysSets().length&&!optedIn())return btn('joinBoard','用昵称上榜','primary');
  if(unsentSets().length&&optedIn())return btn('sendBoard','重试同步','primary');
  const c=boardMetric==='overall'?marks.findIndex(x=>x===null):metricKeys.indexOf(boardMetric);
  if(boardMetric==='overall'&&(c<0||!markCount(marks)))return btn('race-x','选择科目','primary');
  return btn('race-'+c,'练'+cats[c][0],'primary');
}
function rankAction(){
  const marks=dailyBest(),count=markCount(marks),total=overall(marks);
  const title='今日'+cats[state.c][0]+'最高 '+(marks[state.c]??'—')+' 分';
  const progress=total===null?'已练 '+count+' / 4 科':'今日综合 '+total+' 分';
  if(!onlineBoard)return personalStrip(title,progress);
  let info=progress+' · '+(optedIn()?'只保留最高分':'单科即可上榜');
  let cta=btn('jump-'+metricKeys[state.c],'查看'+cats[state.c][0]+'榜','outline');
  if(!optedIn()||posting||unsentSets().length)cta=boardButton(marks);
  if(postError)info=postError;
  if(currentPref().leaving)info='退出尚未完成，请重试。';
  return '<div class="rankStrip"><span class="miniCup">'+ico('cup',22)+'</span><div><b>'+title+'</b><p>'+esc(info)+'</p></div>'+cta+'</div>';
}
function updateStrip(){if($('#roundRank'))$('#roundRank').innerHTML=rankAction()}
function openJoin(){
  const marks=dailyBest(),n=markCount(marks);
  if(!n){toast('今天完成任意一题就能上榜。');return}
  const nick=boardPref.alias||userAlias();
  dialog('加入今日榜单',`<div class="joinForm">
    <p>今天已练 <b>${n} 科</b>。${n===4?'四科综合 '+overall(marks)+' 分。':'补齐其余 '+(4-n)+' 科即可参加综合榜。'}</p>
    <div class="joinMarks">${marks.map((x,i)=>x===null?'':'<span>'+cats[i][0]+'最高 <b>'+x+'</b></span>').join('')}</div>
    <label for="boardName">公开昵称</label><div class="aliasField"><input id="boardName" maxlength="10" autocomplete="off" value="${esc(nick)}">${btn('randomAlias',ico('shuffle',17)+'换一个','outline')}</div>
    <span class="small">2–10 个汉字、字母、数字或下划线，不可为纯数字。建议使用化名。</span>
    <p class="joinNote">确认后，今天每道已答题的最高分作答和后续新高分会发送给服务器复核。口语仅发送转写，录音不上传，答题原文不写入数据库。访客可见昵称、各科与综合排名、分数和组数，可按题组查看。</p>
    <p class="joinNote">只在今天自动参加。当天可退出，保留的成绩次日可在昨日榜查看。清除浏览器数据或更换设备后，可能无法找回此身份。</p>
    <div role="alert" id="joinError"></div>
    <div class="joinChoices">${btn('close','暂不上榜','outline')}${btn('commitBoard','确认参加今日榜','primary')}</div></div>`);
}
async function acceptBoard(){
  const alias=$('#boardName').value.trim();
  if(!/^[\u3400-\u9fffA-Za-z0-9_]{2,10}$/u.test(alias)||/^\d+$/.test(alias)){
    $('#joinError').textContent='昵称格式有误，可以点“换一个”生成昵称。';return;
  }
  if(!todaysSets().length){modal.close();toast('日期已更新，请完成今日练习。');return}
  boardPref={alias,token:boardPref.token||deviceKey(),consent:true,version:3,day:boardDay(),sent:{}};
  if(!persistBoard()){
    boardPref.consent=false;$('#joinError').textContent='浏览器当前无法保存上榜身份。请在允许本地存储的浏览器打开。';return;
  }
  modal.close();boardScope='today';boardPage=0;
  const marks=dailyBest();
  boardMetric=overall(marks)!==null?'overall':metricKeys[marks[state.c]!==null?state.c:marks.findIndex(x=>x!==null)];
  view='board';leaderData=null;boardAddress();
  await postSets();
}
function leaveDialog(){
  dialog('退出今日榜单',`<div class="joinForm"><p>今天的昵称和成绩将从所有公开榜单中移除，并停止今天的自动提交。自己的练习记录会继续保留。若今天重新参加，仍保留当日各科最高分。</p>
  <div class="joinChoices">${btn('close','取消','outline')}${btn('doLeave','确认退出','primary')}</div></div>`);
}
async function apiBoard(payload){
  if(!onlineBoard)throw new Error('本机版未启用公共榜单。');
  const abort=new AbortController(),tid=setTimeout(()=>abort.abort(),12500);
  try{
    const r=await fetch('/api/board',payload?{
      method:'POST',cache:'no-store',credentials:'omit',signal:abort.signal,
      headers:{'content-type':'application/json','x-fourbeat':'daily'},body:JSON.stringify(payload)
    }:{cache:'no-store',credentials:'omit',signal:abort.signal});
    const data=await r.json();
    if(Number.isFinite(data.now))clockDelta=data.now-Date.now();
    if(!r.ok)throw new Error(data.error||'请稍后重试。');
    return data;
  }finally{clearTimeout(tid)}
}
const boardMessage=e=>/[\u3400-\u9fff]/.test(e.message)?e.message:'连接暂时中断，练习记录已保留。';
function listParams(){
  return {version:3,metric:boardMetric,scope:boardScope==='same'?state.g+1:0,previous:boardScope==='previous',page:boardPage};
}
async function fetchBoard(clear=false){
  if(!onlineBoard||posting)return;
  const seq=++listID;
  if(clear)leaderData=null;
  loadingList=true;listError='';
  if(view==='board'&&!leaderData)drawBoard();
  try{
    const data=await apiBoard({action:'list',token:boardPref.token,...listParams()});
    if(seq!==listID)return;
    leaderData=data;
    rememberMarks(data);
  }catch(e){if(seq===listID)listError=boardMessage(e)}
  finally{if(seq===listID){loadingList=false;drawBoard();updateStrip()}}
}
async function postSets(hide=false){
  if(posting||(!hide&&!optedIn()))return;
  if(!hide&&typeof boardPref.token!=='string')return;
  const sets=hide?[]:unsentSets(),historyLength=state.hist.length;
  if(!hide&&!sets.length){if(view==='board')fetchBoard();return}
  const token=boardPref.token,day=boardPref.day;
  if(hide){boardPref.consent=false;persistBoard()}
  posting=true;postError='';listError='';loadingList=false;listID++;
  if(view==='board'){stopMedia();navbar();drawBoard();window.scrollTo(0,0)}
  updateStrip();
  try{
    const data=await apiBoard(hide?{action:'hide',day,token,version:3}:{action:'join',day,token,sets,alias:boardPref.alias,...listParams()});
    if(hide){boardPref.sent={};boardPref.leaving=false;persistBoard();toast('已退出今天的榜单。')}
    else rememberMarks(data);
    if(view==='board'&&boardScope!=='previous'&&data.scope===listParams().scope&&boardMetric===data.metric&&data.page===boardPage)leaderData=data;
    else leaderData=null;
    if(!hide&&data.me&&view==='board'&&leaderData===data)toast('已上榜 · '+metricName(data.metric)+'榜第 '+data.me.rank+' 名');
  }catch(e){postError=boardMessage(e);if(hide){boardPref.leaving=true;persistBoard()}}
  finally{
    posting=false;drawBoard();updateStrip();
    if(view==='board'&&(!leaderData||postError))fetchBoard();
  }
  if(!postError&&!hide&&optedIn()&&state.hist.length>historyLength&&unsentSets().length)postSets();
}
function boardAddress(){
  if(!webShare)return;
  try{window.history.replaceState(null,'',location.pathname+'?board=1&set='+(state.g+1)+'&metric='+boardMetric+'&scope='+boardScope)}catch{}
}
function openBoard(scope='today',metric=boardMetric){
  boardMetric=boards.includes(metric)?metric:'overall';
  boardScope=['today','same','previous'].includes(scope)?scope:'today';
  view='board';leaderData=null;boardPage=0;boardAddress();
  stopMedia();navbar();window.scrollTo(0,0);drawBoard();fetchBoard(true);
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
  let heroTitle=prev?'昨日'+label+'榜':same?'第 '+pad(state.g+1)+' 组 · '+label+'榜':'今日'+label+'榜';
  if(me)heroTitle=displayName+' · '+label+'榜第 '+me.rank+' 名';
  const nextMsg=me?(prev?'昨日':same?'本组':'今日')+label+' '+me.score+' 分 · 同分并列':
    prev?'查看上一天的最终排名':boardMetric==='overall'?
    (count===4?'四科已完成，综合 '+points[0]+' 分。':count?'已练 '+count+' / 4 科，再练'+cats.filter((_,i)=>marks[i]===null).map(x=>x[0]).join('、')+'即可上综合榜。':
    '每科取当天最高分，四科平均分计入综合榜。'):
    (marks[metricKeys.indexOf(boardMetric)]!==null?'本机'+label+'最高 '+marks[metricKeys.indexOf(boardMetric)]+' 分。':'练一道'+label+'题即可参加，重做只取最高分。');
  const metricTabs=boards.map((m,i)=>btn('metric-'+m,'<span>'+metricName(m)+'</span><b>'+(points[i]??'—')+'</b>','metricTab','aria-pressed="'+(boardMetric===m)+'" aria-label="'+metricName(m)+'榜"')).join('');
  let motivation=streakMessage();
  if(me&&!prev&&me.rank>1&&d.page===0&&me.rank<=31){
    const higher=d.entries.filter(x=>x.score>me.score).pop();
    if(higher&&!same)motivation+=' · 再提高 '+(higher.score-me.score)+' 分可追平第 '+higher.rank+' 名';
  }
  const nav=[['today','今日'],['same','同组'],['previous','昨日']].map(([a,t])=>btn('scope-'+a,t,boardScope===a?'chosen':'','aria-pressed="'+(boardScope===a)+'"')).join('');
  const bar=prev?btn('scope-today','回到今天','outline'):boardButton(marks);
  let rows='';
  if(!d)rows=listError?'<div class="quiet">'+esc(listError)+btn('refreshBoard','重新加载','outline')+'</div>':'<div role="status" class="quiet">'+(posting?'正在复核成绩…':'正在读取榜单…')+'</div>';
  else if(!d.total)rows='<div class="noLeaders">'+ico('cup',31)+'<h3>'+(prev?'昨天没有人参加':'等待第一位上榜的同学')+'</h3><p>'+(prev?'今天再来试试吧。':boardMetric==='overall'?(same?'完成本组四科，和好友比较综合成绩。':'可以分时段、跨题组完成四科。'):'从一道'+label+'题开始，邀请朋友一起练。')+'</p></div>';
  else{
    const items=d.entries.map(r=>`<tr class="${r.self?'myRow':''}"><td><span class="place p${r.rank<4?r.rank:0}">${r.rank}</span></td><td><strong>${esc(r.alias)}</strong>${r.self?'<span class="selfTag">我</span>':''}</td>${same?'':'<td>'+r.count+' 组</td>'}<td><strong class="pointsVal">${r.score}</strong></td></tr>`).join('');
    rows=`<table class="ranking"><thead><tr><th>排名</th><th>昵称</th>${same?'':'<th>计分组数</th>'}<th>${boardMetric==='overall'?'综合分':'最高分'}</th></tr></thead><tbody>${items}</tbody></table>`;
    if(d.total>30)rows+='<div class="rankPager">'+btn('backPage','上一页','outline',boardPage?'':'disabled')+'<span>第 '+(boardPage+1)+' / '+Math.ceil(d.total/30)+' 页</span>'+btn('nextPage','下一页','outline',(boardPage+1)*30>=d.total?'disabled':'')+'</div>';
  }
  return `<section class="boardPane">
  <div class="topic"><div><h1>每日榜单</h1><span class="boardDate">${day.replace(/-/g,'.')} · 北京时间 00:00 换榜</span></div>
  ${btn('rulesBoard',ico('circle',17)+'上榜规则','outline ruleBtn')}</div>
  <div class="boardHero"><div><h2>${heroTitle}</h2><p>${nextMsg}</p><div class="heroBtns">${bar}${same?btn('shareOne','邀请同组好友','link'):btn('shareRank','分享榜单','link')}</div></div>${trophy()}</div>
  ${(postError||currentPref().leaving)?'<div role="status" class="warnBoard">'+esc(currentPref().leaving?'尚未成功从公开榜单中移除，请重试退出。':postError)+(currentPref().leaving?btn('doLeave','重试退出','link'):optedIn()?btn('sendBoard','重试','link'):'')+'</div>':''}
  ${prev?'':'<div class="streak">'+ico('spark',17)+'<span>'+esc(motivation)+'</span>'+(markCount(dailyBest())?btn('scoreCard','生成打卡图','link makeCard'):'')+'</div>'}
  <div class="card ranks">
   <div class="rankControls"><div class="modeTabs">${nav}</div>${btn('refreshBoard',ico('redo',17)+'<span>刷新</span>','plain refresh','aria-label="刷新榜单" '+(loadingList||posting?'disabled':''))}</div>
   <div class="metricHead"><span>${prev?'昨日':same?'本组':'今日'}个人最高分</span><span>${same?'仅比较本组':prev?'按昨日最高分':'四科最高分取平均'}</span></div>
   <div class="metricGrid" role="group" aria-label="选择榜单">${metricTabs}</div>
   <div class="rankMeta"><span><b>${label}榜</b> · ${total} 人参与</span><span>${prev?'已结榜':same?'第 '+pad(state.g+1)+' 组':loadingList?'更新中…':'同分并列'}</span></div>
   ${listError&&d?'<p class="small">'+esc(listError)+' 当前显示上次结果。</p>':''}
   ${rows}
   <div class="rankNotes"><span>仅供自测 · 不同题组难度有差异</span>${currentPref().consent&&!prev?btn('leaveBoard','退出今日榜','link',posting?'disabled':''):''}</div>
  </div></section>`;
}

function explainRanks(){
  dialog('每日榜单规则',`
    <h3>选一科就能参加</h3>
    <p>每天按北京时间 00:00 换榜，以上榜时的服务器日期为准。任选一科或多科，每科一题。点“用昵称上榜”确认后，当天后续的新成绩会自动同步。每天练一题就算打卡，打卡仅统计当前浏览器的记录。</p>
    <h3>五个榜单独立排名</h3>
    <p>听力、口语、阅读、写作各有一个单科榜。每科取当天所有题组和重做中的最高分，分数相同并列。拿到 0 分也算完成。</p>
    <p>综合榜取当天四科最高分的平均值，四舍五入到整数。可以分时段、跨题组完成。比如听力 100、口语 82、阅读 100、写作 90，综合就是 93 分。少一科时先参加已练科目的榜单。</p>
    <p>“同组”只比较当前题组的当日最高分，综合分也仅统计这一组。上方分数格显示个人成绩，点击切换公开榜单。题型和难度不同，练习分不代表正式考试成绩。</p>
    <h3>隐私与设备</h3>
    <p>上榜时服务器会复核选择、文本和口语转写，只保存匿名身份标记、昵称、日期、组号、分数与上榜状态等信息，不保存答案或录音。今日榜和昨日榜公开可见。每天首次参加时需确认，可在当日退出。</p>
    <p>免登录身份保存在当前浏览器。换设备或清除数据后可能无法管理之前的名次。榜单每分钟更新，也可以点刷新。</p>`);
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
  if(act==='refreshBoard'){fetchBoard();return true}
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
  activeDay=boardDay();listError='';postError='';leaderData=null;
  if($('#boardName')&&modal.open)modal.close();
  if(view==='board')openBoard('today');
  else if(!rec&&(view==='summary'||view==='practice'&&$('#roundRank')||view==='history')){
    if(view==='summary')view='practice';
    render(false);
  }
}
function boardAfterSubmit(){
  dayCheck();
  if(optedIn()&&unsentSets().length&&!posting)postSets();
}
function setupBoard(){
  icons.cup=trophyPath;
  const params=new URLSearchParams(location.search);
  if(params.get('board')==='1')openBoard(params.get('scope'),params.get('metric'));
  else render();
  if(!onlineBoard){
    setInterval(()=>{if(!document.hidden)dayCheck()},5000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)dayCheck()});
    return;
  }
  apiBoard().then(()=>{dayCheck();if(optedIn()&&unsentSets().length)postSets()}).catch(()=>{});
  window.addEventListener('storage',event=>{
    if(event.key!==boardKey||posting)return;
    try{boardPref=JSON.parse(event.newValue||'{}')||{}}catch{return}
    postError='';updateStrip();
    if(view==='board')fetchBoard();
  });
  window.addEventListener('online',()=>{dayCheck();if(optedIn()&&unsentSets().length)postSets();else if(view==='board')fetchBoard()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){dayCheck();if(view==='board'&&!posting)fetchBoard()}});
  setInterval(()=>{if(!document.hidden)dayCheck()},5000);
  setInterval(()=>{if(!document.hidden&&view==='board'&&!loadingList&&!posting&&!modal.open)fetchBoard()},60000);
}

