"use strict";
const icons={
  grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  history:'<path d="M3 11a9 9 0 1 1 2.25 7M3 5v6h6M12 7v5l3.5 2"/>',
  mark:'<path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.7L5 21z"/>',
  circle:'<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.3a2.75 2.75 0 1 1 4.2 2.4c-1 .6-1.5 1.1-1.5 2.3M12 17h.01"/>',
  clock:'<circle cx="12" cy="14" r="8"/><path d="M12 10v4l2.5 1.5M10 2h4m-2 0v3m6 2 1.5-1.5"/>',
  shuffle:'<path d="M3 6h2.5c6 0 6 12 12 12H21m-3.5-3.5L21 18l-3.5 3.5M3 18h2.5c2 0 3.6-2.1 4.5-3.7m4.1-5C15.1 7.7 16.2 6 18 6h3m-3.5-3.5L21 6l-3.5 3.5"/>',
  listen:'<path d="M3 14v-2a9 9 0 1 1 18 0v2"/><rect x="3" y="12" width="5" height="9" rx="2"/><rect x="16" y="12" width="5" height="9" rx="2"/>',
  speak:'<rect x="8.3" y="2" width="7.4" height="13" rx="3.7"/><path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-3 0h6"/>',
  read:'<path d="M12 6c-3-2-6-2.5-10-1.6v14c4-.9 7-.4 10 1.6 3-2 6-2.5 10-1.6v-14C18 3.5 15 4 12 6zm0 0v14"/>',
  write:'<path d="m14 5 5 5M4 16l-.7 5 5-.7L21 7.6a2.3 2.3 0 0 0 0-3.2l-1.4-1.3a2.3 2.3 0 0 0-3.2 0L4 16zM14 21h7"/>',
  check:'<path d="m5 12 4.5 4.5L19.5 6.5"/>',
  play:'<path fill="currentColor" stroke-width="2.6" d="M6.7 4.5v15L19 12z"/>',
  pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zM15.5 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zM17 10l4 4m0-4-4 4"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
  idea:'<path d="M9 18h6M10 21h4M8.5 15.5C8.5 14 5 12.5 5 9a7 7 0 0 1 14 0c0 3.5-3.5 5-3.5 6.5z"/>',
  redo:'<path d="M3 11a9 9 0 1 1 2.25 7M3 5v6h6"/>',
  spark:'<path d="M10 4l2.5 6L19 13l-6.5 2.5L10 22l-2.5-6.5L1 13l6.5-3zM19 1v6M16 4h6"/>'
};
const ico=(name,size=20)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
const names={
  conversation:['Listen to a Conversation','校园对话'],response:['Listen and Choose a Response','听句选答'],announcement:['Listen to an Announcement','校园通知'],talk:['Listen to an Academic Talk','学术讲座'],
  daily:['Read in Daily Life','日常阅读'],academic:['Read an Academic Passage','学术阅读'],cloze:['Complete the Words','单词补全'],
  repeat:['Listen and Repeat','听后复述'],interview:['Take an Interview','模拟面试'],
  sentence:['Build a Sentence','组词成句'],email:['Write an Email','邮件写作'],discussion:['Write for an Academic Discussion','学术讨论']
};
const cats=[['听力','Listening','listen'],['口语','Speaking','speak'],['阅读','Reading','read'],['写作','Writing','write']];
const $=sel=>document.querySelector(sel),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pad=n=>String(n).padStart(2,'0'),time=n=>pad(Math.floor(n/60))+':'+pad(Math.floor(n%60));
const avg=arr=>Math.round(arr.reduce((x,y)=>x+y,0)/arr.length);
const storageKey='fourbeat.rounds.v2:'+practiceId;
let state={g:0,c:0,p:0,drafts:{},results:{},redo:{},saved:[],hist:[],times:{},speed:1,mute:false,runs:{},rounds:[]};
try{
  const existing=localStorage.getItem(storageKey);
  if(existing)Object.assign(state,JSON.parse(existing));
  else{
    // Keep question IDs stable for past answers, audio files, bookmarks and error review.
    const old=JSON.parse(localStorage.getItem('fourbeat.portable.v1:'+practiceId)||'{}');
    for(const prop of ['results','saved','hist','speed','mute','skills'])if(old[prop]!=null)state[prop]=old[prop];
    for(const [k,v] of Object.entries(old.drafts||{})){
      const [id,c]=k.split('-').map(Number),g=ROUND_PLAN.findIndex(row=>row[c]?.includes(id));
      if(g>=0)state.drafts[[g,c,ROUND_PLAN[g][c].indexOf(id)].join('-')]=v;
    }
  }
}catch{}
let view='practice',filter='all',player=null,rec=null,saving=true,playbacks={},toastTimer;
const sectionKey=(g=state.g,c=state.c)=>g+'-'+c;
const key=(g=state.g,c=state.c,p=state.p)=>[g,c,p].join('-');
const sectionIds=(g=state.g,c=state.c)=>ROUND_PLAN[g][c];
const itemId=()=>sectionIds()[state.p];
const taskKey=()=>sectionKey(itemId(),state.c);
const query=(g=itemId(),c=state.c)=>bank[g][c];
const totalTasks=skills=>skills.reduce((n,c)=>n+sectionIds(state.g,c).length,0);
const allSkills=[0,1,2,3],shortSkills='lsrw';
const skillQuery=new URLSearchParams(location.search).get('skills');
const selectedFromLink=skillQuery&&/^[lsrw]{1,4}$/.test(skillQuery)?allSkills.filter(i=>skillQuery.includes(shortSkills[i])):[];
const savedSkills=allSkills.filter(i=>Array.isArray(state.skills)&&state.skills.includes(i));
state.skills=selectedFromLink.length?selectedFromLink:savedSkills.length?savedSkills:allSkills.slice();
const included=(skills=state.skills)=>skills.map(i=>cats[i][0]).join('、');
function runAt(g=state.g,c=state.c){
  const run=state.runs[sectionKey(g,c)];
  return run?.day===boardDay()?run:null;
}
function newRun(){
  return state.runs[sectionKey()]={day:boardDay(),items:sectionIds().map(()=>null),review:{}};
}
const answered=(g,c)=>runAt(g,c)?.items.filter(i=>i!=null).length||0;
const sectionDone=(g=state.g,c=state.c)=>answered(g,c)===sectionIds(g,c).length;
const sectionData=(g=state.g,c=state.c)=>runAt(g,c)?.items.map(i=>i==null?null:state.hist[i])||sectionIds(g,c).map(()=>null);
const sectionScore=(g=state.g,c=state.c)=>sectionDone(g,c)?avg(sectionData(g,c).map(r=>r.grade.score)):null;
const completed=g=>state.skills.filter(i=>sectionDone(g,i)).length;
const firstBlank=(g,c)=>Math.max(0,runAt(g,c)?.items.findIndex(i=>i==null)??0);
function result(){
  const run=runAt(),p=state.p;
  if(!run||state.redo[key()]||run.items[p]==null)return null;
  return state.hist[run.review[p]??run.items[p]];
}
let choosing=[];
function openSkills(){
  player?.pause();
  choosing=state.skills.slice();
  dialog('选择科目',`<div class="chooseHeader"><span id="chooseCount" aria-live="polite"></span><div>${btn('selectAll','全选','link')}${btn('selectNone','清空','link')}</div></div>
    <div class="chooseGrid">${cats.map(([name,en,ic],i)=>btn('skill-'+i,ico(ic,23)+'<span><b>'+name+'</b><small>'+en+' · '+sectionIds(state.g,i).length+' 题</small></span><i>'+ico('check',14)+'</i>','chooseCard','aria-pressed="false"')).join('')}</div>
    <p class="chooseHint">每科独立计分，答完一科取本轮均分。当天可切科续练，北京时间零点重新开始。${onlineBoard?"单科也能上榜。":"成绩保存在当前浏览器。"}</p>
    ${btn('applySkills','开始练习','primary','id="applySkills"')}`);
  paintSkills();
}
function paintSkills(){
  const n=choosing.length;
  $('#chooseCount').textContent=n?'已选 '+n+' / 4 科':'请至少选一科';
  document.querySelectorAll('.chooseCard').forEach((el,i)=>el.setAttribute('aria-pressed',String(choosing.includes(i))));
  $('#applySkills').disabled=!n;
  $('#applySkills').textContent=n?'开始练习 · '+n+' 科 '+totalTasks(choosing)+' 题':'开始练习';
}
function handleSkills(act,i){
  if(act==='skills'){openSkills();return true}
  if(act==='applySkills'){
    if(!choosing.length)return true;
    state.skills=choosing.slice().sort();
    modal.close();
    const c=state.skills.includes(state.c)&&!result()&&state.drafts[key()]!=null?state.c:firstOpen(state.g);
    goto(state.g,c,c===state.c&&!result()?state.p:undefined);
    return true;
  }
  if(act==='selectAll')choosing=allSkills.slice();
  else if(act==='selectNone')choosing=[];
  else if(act==='skill')choosing=choosing.includes(i)?choosing.filter(j=>j!==i):[...choosing,i];
  else return false;
  paintSkills();return true;
}
const draft=()=>state.drafts[key()]??(query().prefixes?query().prefixes.map(()=>''):query().type==='sentence'?[]:query().choices?null:'');
const main=$('#main'),modal=$('#modal');
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(state))}
  catch{if(saving)toast('浏览器存储不可用，关闭网页后记录可能丢失。');saving=false}
}
function toast(txt){const n=$('#notice');n.textContent=txt;n.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.className='',2900)}
function btn(a,text,cls='plain',attr=''){return '<button type="button" class="'+cls+'" data-action="'+a+'" '+attr+'>'+text+'</button>'}
function dialog(title,html){
  modal.innerHTML='<div class="dialogHead"><h2 id="modaltitle">'+title+'</h2>'+btn('close',ico('close'),'square','aria-label="关闭"')+'</div><div class="dialogBody">'+html+'</div>';
  if(title!=='分享给微信好友')modal.classList.remove('sharing');
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function help(){
  dialog('练习与评分说明',`
    <p>可单练或组合练习。每组听力、阅读各 6 题，口语、写作各 3 题，四科共 18 题，覆盖 12 种任务。共 576 道原创练习，编成 48 组。第 25 到 36 组为新增四科题，第 37 到 48 组继续提供新的口语和写作任务，听读重组复习第 25 到 36 组的题目。前 24 组及既有记录保留。点击组号可选题型。</p>
    <h3>练习分怎么算</h3>
    <p>每题即时反馈。每科答完后，取本轮各题首次提交分数的平均值，四舍五入到整数。比如听力答对 4/6，得 67 分。补词每段算一题，十空题每空 10 分。单题重练只更新错题本和记录，想提高成绩可重练整科或换组。报告按所选科目等权平均。练习不模拟自适应考试，不能换算 ETS 分数。</p>
    <p><b>听后复述</b>　用英文转写与原句的词级编辑距离计算匹配率，忽略大小写和标点。可先回听并修改转写。无法据此判断发音、重音和语调。</p>
    <p><b>面试和写作</b>　按主题词、要点、论证线索、篇幅、重复度或格式做规则估分。过短、照抄或离题会限制得分。可接受的同义表达也可能漏判。请对照范例检查语意、语法和论证质量。</p>
    <h3>录音和记录</h3>
    <p>允许麦克风后可录音回放。录音时页面会根据音量估算停顿，仅供回听参考。若浏览器提供英文语音识别，音频可能由浏览器厂商的在线服务处理。也可以跳过录音，手动输入英文。录音仅供本页临时回放，刷新后清除。作答、分数和收藏保留在当前浏览器。</p>
    <p>题目链接不含作答。成绩卡只含日期、得分和练习进度。答题记录保留在这台设备的当前浏览器。错题本收录最近一次低于 80 分的题目和主动收藏。重做后更新最近分数，练习记录保留历史提交。</p>
    ${onlineBoard?`<h3>每日榜单</h3>
    <p>自愿参加。本浏览器首次确认后，每科完成后自动上传该组当日最佳整轮作答给 Fourbeat 云端复核，可随时关闭。单科取当日最高分，综合取四科当日最高分的平均值，可分组完成。公开榜单只显示昵称、成绩、组数与名次，服务器不保存作答原文。可在每日榜单退出当天排名。</p>`:`<h3>本机成绩</h3><p>以北京时间自然日统计各科最高分，凑齐四科后显示综合均分。你可以保存成绩卡，发给朋友。也可在“今日成绩”中粘贴群友分享的打卡文字，按昵称生成群接龙榜。当前版本不会将成绩上传到公共榜单。</p>`}
    <h3>材料依据</h3>
    <p>题型参考 ETS 新版考试说明与公开练习卷。第 25–48 组写作参考 2026 年 36 份考后回忆与解析，按话题和交际目的重新创作，组句为相关情境的语法练习。所有题目均为非官方练习，音频采用合成语音。</p>
    <div class="links"><a href="https://www.ets.org/toefl/test-takers/ibt/about/content.html" target="_blank" rel="noopener">ETS 考试结构</a><a href="https://www.ets.org/pdfs/toefl/toefl-ibt-test-overview.pdf" target="_blank" rel="noopener">ETS 题型与评分指南</a><a href="https://www.ets.org/pdfs/toefl/toefl-ibt-teachers-resources-practice-test-2.pdf" target="_blank" rel="noopener">ETS 公开练习卷 2</a></div>`);
}
const seriesBands=[['全部练习',0,ROUND_PLAN.length],['听读首轮',0,12],['听读复练',12,24],['新题首轮',24,36],['新题复练',36,ROUND_PLAN.length]];
let filterBand=0,filterType='',onlyNew=false;
function pick(){
  player?.pause();
  const ranges=seriesBands.filter(([,a,b])=>a<ROUND_PLAN.length&&b>a);
  const types=cats.map(([label],i)=>'<optgroup label="'+label+'">'+[...new Set(bank.map(row=>row[i].type))].map(t=>'<option value="'+t+'">'+names[t][1]+'</option>').join('')+'</optgroup>').join('');
  dialog('选择练习组',`<div class="bankFilters">
    <select id="pickBand" aria-label="按题组范围筛选">${ranges.map(([t,a,b],n)=>'<option value="'+n+'">'+t+' '+pad(a+1)+'–'+pad(Math.min(ROUND_PLAN.length,b))+'</option>').join('')}</select>
    <select id="pickType" aria-label="按题型筛选"><option value="">全部题型</option>${types}</select>
    <div><label><input type="checkbox" id="onlyNew">只看未完成</label><span id="pickCount" aria-live="polite"></span></div>
    </div><div class="picker" id="pickList"></div>`);
  $('#pickBand').value=String(filterBand);$('#pickType').value=filterType;$('#onlyNew').checked=onlyNew;
  for(const id of ['pickBand','pickType','onlyNew'])$('#'+id).onchange=drawPicks;
  drawPicks();
}
function drawPicks(){
  filterBand=Number($('#pickBand').value);filterType=$('#pickType').value;onlyNew=$('#onlyNew').checked;
  const [,a,b]=seriesBands[filterBand]||seriesBands[0];
  const cards=[];
  ROUND_PLAN.forEach((row,i)=>{
    if(i<a||i>=b)return;
    const subject=row.findIndex((ids,c)=>ids.some(id=>bank[id][c].type===filterType));
    if(filterType&&subject<0)return;
    const columns=subject>=0?[subject]:state.skills;
    const c=subject>=0?subject:firstOpen(i);
    const ids=row[c],matches=ids.map((id,p)=>p).filter(p=>query(ids[p],c).type===filterType);
    const p=subject<0?firstBlank(i,c):matches.find(p=>runAt(i,c)?.items[p]==null)??matches[0];
    const q=query(ids[p],c);
    const done=columns.reduce((n,s)=>n+answered(i,s),0),count=totalTasks(columns);
    if(onlyNew&&(subject>=0?matches.every(j=>runAt(i,c)?.items[j]!=null):done===count))return;
    const title=columns.length>1?(i>=24?'写作 · '+query(row[3][2],3).skill:columns.map(s=>cats[s][0]+' '+row[s].length).join(' · ')):names[q.type][1]+' · '+q.skill;
    const hint=(i<12?'听读首轮':i<24?'听读复练':i<36?'新题首轮':'口写新题 · 听读复练')+(columns.length===1?' · 第 '+(p+1)+' 题':'');
    cards.push(btn('pick-'+i+'-'+c+'-'+p,'<b>第 '+pad(i+1)+' 组</b><span>'+(done===count?'已完成':done+' / '+count+' 题')+'</span><small>'+esc(title)+'</small><small class="muted">'+hint+'</small>','pick'+(i===state.g?' picked':'')));
  });
  $('#pickCount').textContent=cards.length+' 组 · '+(filterType?'点击直达该题型':'今日进度');
  $('#pickList').innerHTML=cards.join('')||'<div class="bankEmpty">这个范围内没有匹配的练习。'+btn('resetPick','查看全部','link')+'</div>';
}
function speakSeries(q){
  if(!q.series)return '';
  const start=itemId()-q.step+1;
  return '<div class="seriesLine"><b>跨组连练 · '+esc(q.series)+'</b><span>'+q.step+' / '+q.steps+'</span><div>'+Array.from({length:q.steps},(_,i)=>btn('visit-'+(start+i)+'-1',i+1,'seriesStep','aria-label="第 '+(i+1)+(q.type==='repeat'?' 句':' 问')+'" aria-pressed="'+(q.step===i+1)+'"'+(state.results[sectionKey(start+i,1)]?' data-done="yes"':''))).join('')+'</div></div>';
}
function navbar(){
  $('#help').innerHTML=ico('circle',22);
  $('#nav').innerHTML=[['practice','grid','每日练习'],['board','cup',onlineBoard?'每日榜单':'今日成绩'],['history','history','练习记录'],['saved','mark','错题本']].map(([a,i,t])=>btn(a,ico(i,18)+t,'navbtn'+((view==='summary'?'practice':view)===a?' active':''))).join('');
}
function timer(){
  if(view==='practice'&&!document.hidden&&!modal.open&&!result()){
    state.times[state.g]=(state.times[state.g]||0)+1;
    const el=$('#timer');if(el)el.textContent=time(state.times[state.g]);
    if(state.times[state.g]%5===0)save();
  }
}
setInterval(timer,1000);
window.addEventListener('pagehide',()=>{save();stopMedia()});
window.addEventListener('pageshow',event=>{if(event.persisted)initPlayer()});
function topBlock(){
  return `<div class="topic"><div class="flex"><h1>自由练习</h1>${btn('picker','第 '+pad(state.g+1)+' 组 '+ico('down',16),'groupBtn','aria-label="选择练习组，第 '+(state.g+1)+' 组"')}</div><div class="flex controls">${btn('skills','<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 7h4m6 0h8M3 17h9m6 0h3"/><circle cx="10" cy="7" r="3"/><circle cx="15" cy="17" r="3"/></svg>选择科目','skillBtn switch','aria-haspopup="dialog"')}<span class="timer"  title="本组累计答题时间">${ico('clock',19)}<span id="timer">${time(state.times[state.g]||0)}</span></span>${btn('shuffle',ico('shuffle',17)+'换一组','outline switch')}</div></div>
  <div class="tabs" style="grid-template-columns:repeat(${state.skills.length},minmax(0,1fr))" role="group" aria-label="切换考试科目">${state.skills.map(i=>{const [zh,en,ic]=cats[i];return btn('tab-'+i,`${ico(ic,23)}<b>${zh}</b><span>${answered(state.g,i)} / ${sectionIds(state.g,i).length} 题</span><i class="${sectionDone(state.g,i)?'done':''}">${sectionDone(state.g,i)?ico('check',13):''}</i>`,'tab'+(state.c===i?' on':''),'aria-pressed="'+(state.c===i)+'"')}).join('')}</div>`;
}
function audioPanel(){
  const n=itemId(),id=(state.c?'s':'l')+n;
  const version=state.c===0&&n>=72&&n<=143?'?v=us48b':'';
  const [dur,bars]=wave[id];
  const waveform=bars.map((h,i)=>'<i style="height:'+Math.max(8,h)+'%"></i>').join('');
  return `<div class="player">
  <div class="art" aria-hidden="true"><div class="glow"></div><div class="ring"></div><div class="ring ring2"></div><span class="note n1">♪</span><span class="note n2">♫</span><span class="star st1">✦</span><span class="star st2">✦</span><img src="headset.webp" alt=""></div>
  <audio id="source" playsinline webkit-playsinline preload="metadata" src="audio/${id}.mp3${version}"></audio>
  ${btn('play',ico('play',30),'play','id="play" aria-label="播放音频"')}
  <div class="track"><div class="wave" id="wave">${waveform}<input id="scrub" aria-label="音频进度" type="range" value="0" max="${dur}" step="0.01"></div>
  <div class="trackBottom"><span><b id="pos">00:00</b><span class="slash"> / </span><span id="duration">${time(dur)}</span></span><div>${btn('speed',(state.speed===1?'1.0':state.speed)+'×','speed','id="speed" title="切换语速" aria-label="切换语速"')}${btn('mute',ico(state.mute?'mute':'sound',19),'sound','id="mute" aria-label="切换静音"')}</div></div></div>
  </div>`;
}
function choices(q){
  return `<h3 class="prompt" lang="en">${esc(q.prompt)}</h3><div class="answers" role="group" aria-label="选择答案">${q.choices.map((t,i)=>{
    const sel=draft()===i,correct=result()&&q.answer===i,wrong=result()&&sel&&!correct;
    return btn('option-'+i,`<b>${letters[i]}</b><span lang="en">${esc(t)}</span>${correct?ico('check'):wrong?ico('close'):''}`,'option'+(sel?' selected':'')+(correct?' correct':wrong?' wrong':''),'aria-pressed="'+sel+'" '+(result()?'disabled':''))
  }).join('')}</div>`;
}
function transcript(q){
  return `<details><summary>听力原文</summary><div class="script" lang="en">${q.lines.map(l=>'<p>'+(q.type==='conversation'?'<b>'+(l.voice==='m'?'Man':'Woman')+'</b>　':'')+esc(l.text)+'</p>').join('')}</div></details>`;
}
function box(placeholder,short=false){
  return `<div class="entry"><textarea id="essay" lang="en" aria-label="${placeholder}" spellcheck="false" autocomplete="off" maxlength="${short?1000:5000}" rows="${short?3:7}" placeholder="${placeholder}">${esc(draft())}</textarea><span id="count">${words(draft()).length} 词</span></div>`;
}
function micPanel(q){
  const repeat=q.type==='repeat';
  return audioPanel()+`<h3 class="prompt voice">${repeat?'Listen carefully. Then repeat exactly what you heard.':esc(q.prompt)}</h3>
    <div class="recordRow">${btn('record',ico('speak')+(playbacks[key()]?'重新录音':'开始录音'),'outline record','id="record"')}<span id="recTime">${time(0)}</span><span class="muted">建议 ${repeat?(wave['s'+itemId()][0]<5?8:12):45} 秒</span></div>
    <div id="replay">${playbacks[key()]?'<audio controls src="'+playbacks[key()]+'"></audio>':''}</div>
    <p class="small" id="recMsg">无法录音时可直接输入英文，或在浏览器中打开。自动转写可能使用浏览器的在线语音服务。</p>
    ${box(repeat?'输入或校对你复述的英文句子…':'输入或校对你的英文回答…',true)}`;
}
function renderGaps(q){
  const list=blanksFor(q),values=draft();
  let i=0;
  const passage=esc(q.passage).replace(/\{\{.*?\}\}/g,()=>{
    const {prefix,suffix}=list[i],n=suffix.length,value=values[i];
    i++;
    return '<span class="blank">'+esc(prefix)+'<input type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="'+(i===list.length?'done':'next')+'" data-gap="'+(i-1)+'" aria-label="第 '+i+' 空，补 '+n+' 个字母" value="'+esc(value)+'" maxlength="28" style="width:'+Math.max(2.6,n*1.23+.92)+'ch" placeholder="'+'_'.repeat(n)+'"></span>';
  });
  return '<div class="gapIntro"><span>补全剩余字母，每空 10 分。空白计 0 分。</span><b id="gapCount">已填 '+values.filter(x=>x.trim()).length+' / '+list.length+'</b></div><article class="passage gaps" lang="en">'+passage+'</article>';
}
function reviewGaps(q,values){
  const marks=markBlanks(q,values);
  let i=0;
  const passage=esc(q.passage).replace(/\{\{.*?\}\}/g,()=>{
    const v=marks[i++];
    return '<span class="gapKey '+(v.right?'isRight':'isWrong')+'"><sup>'+i+'</sup>'+esc(v.word)+'</span>';
  });
  const rows=marks.map(({word,prefix,suffix,hint,right,guess},idx)=>'<li><b class="'+(right?'isRight':'isWrong')+'">'+(right?'✓':'×')+' '+(idx+1)+'</b> <div><span lang="en">'+(right?'':'<del>'+esc(guess)+'</del> → ')+esc(prefix)+'<strong>'+esc(suffix)+'</strong></span><small>'+esc(hint)+'</small></div></li>').join('');
  return '<article class="passage gaps" lang="en">'+passage+'</article><h4>逐空核对</h4><ol class="gapReview">'+rows+'</ol>';
}
function reading(q){
  if(q.prefixes)return renderGaps(q);
  if(q.type==='cloze'){
    const n=fullWord(q).length-q.prefix.length;
    return '<p class="instruction">补全下文中的单词，填写剩余 '+n+' 个字母。</p><article class="passage" lang="en">'+esc(q.passage).replace(/\{\{[^}]+\}\}/,'<span class="blank">'+esc(q.prefix)+'<input id="cloze" value="'+esc(draft())+'" aria-label="补全单词，填写剩余字母" autocomplete="off" spellcheck="false" maxlength="28" style="width:'+Math.max(4,n*1.2)+'ch" placeholder="'+'_'.repeat(n)+'"></span>')+'</article>';
  }
  return '<article lang="en" class="passage">'+esc(q.passage)+'</article>'+choices(q);
}
function sentence(q){
  const arr=draft(),seq=q.parts.map((_,i)=>i).sort((i,j)=>Math.sin((itemId()+8)*(i+2))-Math.sin((itemId()+8)*(j+2)));
  if(seq.every((x,i)=>x===i))seq.push(seq.shift());
  return `<p class="instruction">点击词块组成完整句子，点选已放入的词块可撤回。</p>
  <article class="passage" lang="en">${esc(q.context)}</article>
  <div class="pieceLine"><b>你的句子</b>${btn('clear','清空','link','id="reset" '+(arr.length?'':'disabled'))}</div>
  <div class="chips arranged" lang="en">${arr.map((i,n)=>btn('remove-'+n,esc(q.parts[i]),'chip filled')).join('')||'<span class="muted">从下方选择词块</span>'}<span>${q.end}</span></div>
  <div class="chips" lang="en">${seq.map(i=>btn('add-'+i,esc(q.parts[i]),'chip',arr.includes(i)?'disabled':'')).join('')}</div>`;
}
function writing(q){
  if(q.type==='sentence')return sentence(q);
  return `<article class="passage" lang="en">${esc(q.context)}${q.peers?q.peers.map(p=>'<p><b>'+esc(p.name)+'</b>　'+esc(p.text)+'</p>').join(''):''}</article>
  <p class="task" lang="en">${esc(q.prompt)}</p>${q.points?'<ul class="points" lang="en">'+q.points.map(p=>'<li>'+esc(p.label)+'</li>').join('')+'</ul>':''}
  <div class="pieceLine"><b>你的回答</b><span class="muted">${q.type==='email'?'建议用时 7 分钟':'建议用时 10 分钟 · 至少 100 词'}</span></div>${box('Write your response here…')}`;
}
function canSubmit(){
  const d=draft(),q=query();
  return q.prefixes?d.some(v=>v.trim()):q.choices?Number.isInteger(d):q.type==='sentence'?d.length===q.parts.length:!!d.trim();
}
function answerText(q,a){
  if(q.prefixes)return markBlanks(q,a).map(v=>v.guess).join(' / ');
  if(q.choices)return letters[a]+'　'+q.choices[a];
  if(q.type==='cloze')return a.toLowerCase().trim().startsWith(q.prefix.toLowerCase())?a:q.prefix+a.trim();
  if(q.type==='sentence')return a.map(i=>q.parts[i]).join(' ')+q.end;
  return a;
}

function gradeBlock(q,data,current=true){
  const {grade:r,answer}=data,oral=['repeat','interview'].includes(q.type);
  const aText=esc(answerText(q,answer)),approx=!!r.metrics;
  let rows='';
  if(r.metrics)rows='<div class="metrics">'+r.metrics.map(([t,num,max])=>'<div><span>'+t+'</span><b>'+num+' / '+max+'</b><i><i style="width:'+num/max*100+'%"></i></i></div>').join('')+'</div>';
  const ans='<div class="answerBox"><h4>'+(oral?'你的转写':'你的回答')+'</h4><div lang="en">'+aText+'</div>'+(current&&oral&&playbacks[key()]?'<audio controls src="'+playbacks[key()]+'"></audio>':'')+'</div>';
  const prompt=q.type==='repeat'?q.prompt:q.type==='cloze'?q.passage.replace(/\{\{.*?\}\}/,q.prefix+'____'):q.prompt||q.context;
  const source=q.lines?transcript(q):q.passage||q.peers||q.points?'<details><summary>查看题目材料</summary><article class="passage" lang="en">'+esc(q.passage?q.passage.replace(/\{\{(.*?)\}\}/,'$1'):q.context)+' '+esc((q.points||q.peers||[]).map(p=>p.label||p.text).join(' '))+'</article></details>':'';
  return `<div class="feedback">
   <div class="gradeTop">${q.choices||q.type==='sentence'||(q.type==='cloze'&&!q.prefixes)?'<span class="verdict '+(r.score===100?'ok':'miss')+'">'+ico(r.score===100?'check':'close',24)+'</span>':'<div class="taskMark"><small>本题</small><b>'+r.score+' 分</b></div>'}<div><h3>${esc(r.head)}</h3><span class="muted">${approx?'规则估分':oral?'转写匹配率':'本题解析'} · ${esc(q.skill)}</span></div></div>
   ${rows}
   ${current&&(q.lines||oral)?audioPanel():''}
   ${q.prefixes?reviewGaps(q,answer):'<p class="resultPrompt" lang="en">'+esc(prompt)+'</p>'+ans}
   ${r.checks?.length?'<div class="checks">'+r.checks.map(([a,b])=>'<div><b>'+esc(a)+'</b><span>'+esc(b)+'</span></div>').join('')+'</div>':''}
   ${q.choices&&q.answer!==answer?'<p class="right"><b>参考答案</b>　'+letters[q.answer]+'　'+esc(q.choices[q.answer])+'</p>':''}
   <h4>作答分析</h4>${r.notes.map(n=>'<p>'+esc(n)+'</p>').join('')}
   ${data.voice?'<h4>录音回听提示</h4><p>'+esc(data.voice)+'</p><p class="small">由设备音量估计，环境声可能影响结果。此项不计分。</p>':''}
   <div class="advice"><h4>${ico('idea',19)}针对性建议</h4><p>${esc(r.focus)}</p>${r.extra?'<p>'+esc(r.extra)+'</p>':''}</div>
   ${q.prefixes?'':source}
   ${r.sample&&q.type!=='repeat'?'<details '+(q.type==='sentence'?'open':'')+'><summary>'+(q.type==='sentence'?'参考语序':'参考范例')+'</summary><div lang="en" class="passage">'+esc(r.sample)+'</div></details>':''}
   <p class="small">${cats[data.c][0]} · 情境改编练习${oral?' · 仅分析文字，不评发音':''}${approx?' · 关键词可能漏判同义表达':''}</p></div>`;
}
function progressButtons(c,report=false){
  return '<div class="taskTrack" role="group" aria-label="'+cats[c][0]+'题号">'+sectionData(state.g,c).map((r,p)=>{
    const score=r?.grade.score,flag=!r?'blank':score===100?'ok':score===0?'miss':'part';
    const label='第 '+(p+1)+' 题，'+(r?'计分 '+score+' 分':'未提交');
    const mark=flag==='blank'?'':flag==='ok'?ico('check',14):flag==='miss'?ico('close',14):'<small>'+score+'</small>';
    return btn('step-'+c+'-'+p,'<b>'+(p+1)+'</b>'+mark,'step '+flag,'aria-label="'+label+'" title="'+label+'" aria-pressed="'+(!report&&state.c===c&&state.p===p)+'"');
  }).join('')+'</div>';
}
function roundHeader(){
  const {g,c,p}=state,done=sectionDone(),n=sectionIds().length,k=answered(g,c);
  const again=runAt()?.items[p]!=null&&(state.redo[key()]||runAt().review[p]!=null);
  const label=done?'<strong>'+sectionScore()+' <small>分</small></strong>':'<span>已答 '+k+' 题</span>';
  const note=again?'单题重练不改分，本轮此题计 '+state.hist[runAt().items[p]].grade.score+' 分。':done?'本轮按每题首次作答取平均。':k?'还差 '+(n-k)+' 题出分，每题只计首次作答。':'答完 '+n+' 题取均分，当天可分次练习。';
  return `<div class="roundHead">
    <div class="roundLine"><b>${cats[c][0]} · ${done?'本轮得分':'第 '+(p+1)+' / '+n+' 题'}</b>${label}</div>
    ${progressButtons(c)}
    <div class="roundHint"><span>${note}</span>${done?btn('restart','重练整科','link'):result()?btn('next','下一题 →','link'):''}</div>
  </div>`;
}
function showQ(){
  const q=query(),r=result(),done=sectionDone(),finished=completed(state.g)===state.skills.length,bookmarked=state.saved.includes(taskKey());
  const item=r?gradeBlock(q,r):[()=>audioPanel()+choices(q),()=>micPanel(q),()=>reading(q),()=>writing(q)][state.c]();
  const next=btn('next',finished?'查看本组报告':done?'下一科':'下一题','primary');
  const newSets=state.g<24&&!state.seenNewSets?'<aside class="newSets"><div><b>新增 24 组练习</b><span>写作回忆题改编 · 听说读写共 288 道新题</span></div>'+btn('freshStart','从第 25 组开始','link')+btn('hideSets',ico('close',15),'square','aria-label="关闭新题提示"')+'</aside>':'';
  return topBlock()+newSets+`<section class="card">
    ${roundHeader()}
    ${done?'<div id="roundRank">'+rankAction()+'</div>':''}
    <div class="heading"><h2 lang="en">${names[q.type][0]}</h2><span class="tag">${names[q.type][1]}</span>${btn('mark',ico('mark',22),'square bookmark'+(bookmarked?' marked':''),'aria-label="'+(bookmarked?'取消收藏':'收藏本题')+'" aria-pressed="'+bookmarked+'" title="'+(bookmarked?'取消收藏':'收藏本题')+'"')}</div>
    <div class="item" id="question">${item}</div>
    <div class="foot roundFoot">${r?btn('retry',ico('redo',17)+'单题重练','outline')+next:
        (runAt()?.items[state.p]!=null?btn('cancelRetry','退出重练','outline'):'<span class="small">本题提交后显示解析</span>')+btn('submit','提交答案','primary','id="submit" '+(canSubmit()?'':'disabled'))}</div>
    ${q.series?'<details class="moreSeries"><summary>同一场景的其他口语题</summary>'+speakSeries(q)+'</details>':''}
  </section>`;
}
function summary(){
  if(completed(state.g)!==state.skills.length){view='practice';return showQ()}
  const scores=state.skills.map(i=>sectionScore(state.g,i)),lowest=Math.min(...scores);
  const low=state.skills[scores.indexOf(lowest)];
  const focus=sectionData(state.g,low).reduce((a,b)=>b.grade.score<a.grade.score?b:a);
  const q=query(focus.g,low);
  return `<div class="topic"><h1>本组报告</h1>${btn('picker','第 '+pad(state.g+1)+' 组 '+ico('down',16),'groupBtn')}</div>
    <section class="card report"><div class="gradeTop"><div class="bigscore">${avg(scores)}<small> / 100</small></div><div><h3>${scores.length===1?cats[low][0]+"本轮得分":"所选科目均分"}</h3><span class="muted">累计用时 ${time(state.times[state.g]||0)} · 已完成 ${totalTasks(state.skills)} 题</span></div></div>
    <div id="roundRank">${rankAction()}</div>
    <p class="small">点击题号复盘本轮首次答案。✓ 表示满分，× 表示未得分，数字标注部分得分。</p>
    ${state.skills.map((i,j)=>'<div class="skillRow">'+ico(cats[i][2],22)+'<b>'+cats[i][0]+'</b><span>'+sectionIds(state.g,i).length+' 题</span><strong>'+scores[j]+' 分</strong>'+btn('tab-'+i,'复盘','outline')+'</div>'+progressButtons(i,true)).join('')}
    <div class="advice"><h4>${ico('idea',18)}${lowest<100?'建议先练'+cats[low][0]+'第 '+(focus.p+1)+' 题 · '+esc(q.skill):'这组全部满分'}</h4><p>${lowest<100?esc(focus.grade.focus):'换一组练习，尝试减少回放次数并记录用时。'}</p></div>
    <p class="small">本组按各科本轮均分等权计算。单题重练不改变成绩，每日榜单取各科当天完整一轮的最高分。练习分无法换算为 ETS 成绩。</p>
    <div class="foot">${btn('skills','选择科目','outline')}${btn('newgroup','下一组练习','primary')}</div></section>`;
}
const stamp=d=>new Date(d).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
function historyList(){
  const practiced=Object.keys(state.results).length,done=dailyBest().filter(x=>x!==null).length,avgScore=practiced?avg(Object.values(state.results).map(r=>r.grade.score)):'—';
  return `<div class="topic"><h1>练习记录</h1>${btn('practice','继续练习','outline')}</div>
  <div class="stats"><div><span>今日完成科目</span><b>${done} <small>/ 4</small></b></div><div><span>已练题数</span><b>${practiced} <small>/ ${bank.length*4}</small></b></div><div><span>各题最近一次均分</span><b>${avgScore}</b></div></div>
  <section class="card log"><h2>提交记录</h2>${state.hist.length?state.hist.slice().reverse().map((e,i)=>logRow(e,'past-'+(state.hist.length-1-i),stamp(e.date))).join(''):empty('history','还没有练习记录','提交第一道题后，就能在这里回看答案与分析。')}</section>`;
}
function empty(icon,title,text){
  return '<div class="empty">'+ico(icon,40)+'<h3>'+title+'</h3><p>'+text+'</p>'+btn('practice','开始练习','primary')+'</div>';
}
function savedPage(){
  const ids=Array.from(new Set([...Object.keys(state.results).filter(k=>state.results[k].grade.score<80),...state.saved])).filter(k=>filter==='all'||(filter==='marks'?state.saved.includes(k):state.results[k]?.grade.score<80));
  return `<div class="topic"><h1>错题本</h1>${btn('practice','继续练习','outline')}</div>
  <section class="card log"><div class="filters">${[['all','全部'],['errors','待巩固'],['marks','我的收藏']].map(([a,n])=>btn('filter-'+a,n,'outline'+(filter===a?' picked':''))).join('')}</div>
  <p class="small">最近一次低于 80 分的题目自动列入待巩固。手动收藏的题目会一直保留，直到你取消收藏。</p>
  ${ids.length?ids.reverse().map(k=>{const [g,c]=k.split('-').map(Number);return logRow({g,c,grade:state.results[k]?.grade},'visit-'+k,state.saved.includes(k)?'已收藏':'待巩固')}).join(''):empty('mark','暂时没有题目','点击题目右上角的书签，即可收藏到这里。')}</section>`;
}
function logRow(e,act,label){
  const q=query(e.g,e.c),str=e.grade?e.grade.score+' 分':'未提交';
  return btn(act,ico(cats[e.c][2],22)+'<div><b>'+(e.pack==null?cats[e.c][0]:'第 '+pad(e.pack+1)+' 组 · 第 '+(e.p+1)+' 题')+' · '+names[q.type][1]+'</b><span>'+esc(q.skill)+'</span></div><span class="date">'+label+'</span><b class="scoreVal">'+str+'</b>','logRow');
}
function render(scroll=true){
  if(state.g>=24)state.seenNewSets=true;
  stopMedia();navbar();
  if(view!=='board'&&new URLSearchParams(location.search).has('board'))changeLink();
  main.innerHTML=({practice:showQ,history:historyList,saved:savedPage,summary,board:boardScreen}[view])();
  initPlayer();save();
  if(scroll)window.scrollTo(0,0);
}
function goto(g,c,p=firstBlank(g,c)){
  if(!state.skills.includes(c)){state.skills=[...state.skills,c].sort();toast('已将'+cats[c][0]+'加入当前练习。')}
  state.g=g;state.c=c;state.p=p;changeLink();view='practice';render();
}
function visitOriginal(id,c,preferred){
  const g=[preferred,state.g,...ROUND_PLAN.map((_,i)=>i)].find(i=>ROUND_PLAN[i]?.[c].includes(id));
  if(g!=null)goto(g,c,sectionIds(g,c).indexOf(id));
}
function firstOpen(g){return state.skills.find(i=>!sectionDone(g,i))??state.skills[0]}
function nextItem(){
  const {g,c,p}=state,items=runAt()?.items;
  if(items)for(let j=1;j<=items.length;j++){
    const idx=(p+j)%items.length;
    if(items[idx]==null)return goto(g,c,idx);
  }
  for(let m=1;m<=4;m++){
    const i=(c+m)%4;
    if(state.skills.includes(i)&&!sectionDone(g,i))return goto(g,i);
  }
  view='summary';render();
}
function nextGroup(mix){
  const available=ROUND_PLAN.map((_,i)=>i).filter(i=>i!==state.g&&completed(i)<state.skills.length);
  let g=(state.g+1)%ROUND_PLAN.length;
  if(mix&&available.length)g=available[Math.floor(Math.random()*available.length)];
  else if(available.length)g=available.find(i=>i>state.g)??available[0];
  goto(g,firstOpen(g));
}
function submit(){
  if(!canSubmit()||result()||rec)return;
  const {g,c,p}=state,answer=draft(),date=boardNow(),run=runAt()||newRun();
  const review=run.items[p]!=null;
  const data={g:itemId(),pack:g,c,p,answer,grade:scoreAnswer(query(),answer),date,review};
  if(c===1)data.voice=voiceAdvice(micStats[key()],query(),answer);
  delete state.redo[key()];delete state.drafts[key()];
  state.results[taskKey()]=data;
  const index=state.hist.push(data)-1;
  if(review)run.review[p]=index;
  else{
    run.items[p]=index;
    if(run.items.every(j=>j!=null)){
      const entries=run.items.map(j=>state.hist[j]);
      state.rounds.push({g,c,date,answer:entries.map(r=>r.answer),grade:{score:avg(entries.map(r=>r.grade.score))}});
    }
  }
  render();boardAfterSubmit();
  $('.roundHead')?.scrollIntoView({block:'start',behavior:'auto'});
}
function clearAttempt(k){
  delete state.redo[k];delete state.drafts[k];delete micStats[k];
  if(playbacks[k]){URL.revokeObjectURL(playbacks[k]);delete playbacks[k]}
}
function retry(){
  if(!result())return;
  clearAttempt(key());state.redo[key()]=true;
  render();
}
function askRestart(){
  if(!sectionDone())return;
  dialog('重练整科',`<p>从第 1 题重新练习${cats[state.c][0]}，答完 ${sectionIds().length} 题后重新计算均分。今日最高分和原来的答题记录都会保留。</p><div class="foot">${btn('close','取消','outline')}${btn('restartNow','开始新一轮','primary')}</div>`);
}
function restartSection(){
  if(!sectionDone())return;
  sectionIds().forEach((_,p)=>clearAttempt(key(state.g,state.c,p)));
  newRun();goto(state.g,state.c,0);
}
function update(){if($('#submit'))$('#submit').disabled=!canSubmit()||!!rec;save()}
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.matches('[data-gap]')&&!e.isComposing){
    e.preventDefault();
    const next=$('[data-gap="'+(Number(e.target.dataset.gap)+1)+'"]');
    if(next)next.focus();else $('#submit')?.focus();
  }
});
document.addEventListener('input',e=>{
  if(e.target.matches('[data-gap]')){
    const a=draft().slice();a[Number(e.target.dataset.gap)]=e.target.value;state.drafts[key()]=a;
    $('#gapCount').textContent='已填 '+a.filter(x=>x.trim()).length+' / '+a.length;update();return;
  }
  if(e.target.id==='relayAlias'){aliasEdit();return}
  if(['essay','cloze'].includes(e.target.id)){
    state.drafts[key()]=e.target.value;
    if($('#count'))$('#count').textContent=words(draft()).length+' 词';
    update();
  }
  if(e.target.id==='scrub'&&player&&Number.isFinite(player.duration)){player.currentTime=+e.target.value;syncAudio()}
});
document.addEventListener('click',e=>{
  const target=e.target.closest('[data-action]');
  if(!target)return;
  e.preventDefault();
  const [act,n,z,pos]=target.dataset.action.split('-'),i=Number(n);
  if(rec&&act!=='record'){toast('请先结束本次录音，再继续操作。');return}
  if(handleSkills(act,i)||relayAction(act,n)||boardEvents(act,n))return;
  if(act==='share'||act==='shareAll'||act==='shareOne'){sharePanel(act==='shareOne');return}
  if(act==='scoreCard'){scoreCard();return}
  if(act==='copyShare'){copyShare();return}
  if(act==='close'){modal.close();return}
  if(act==='help'){help();return}
  if(act==='freshStart'){state.seenNewSets=true;goto(24,firstOpen(24));return}
  if(act==='hideSets'){state.seenNewSets=true;target.closest('.newSets')?.remove();save();return}
  if(act==='picker'){pick();return}
  if(act==='resetPick'){filterBand=0;filterType='';onlyNew=false;pick();return}
  if(act==='pick'){modal.close();goto(i,z!==undefined?Number(z):firstOpen(i),pos==null?undefined:+pos);return}
  if(act==='past'){
    const d=state.hist[i],q=query(d.g,d.c);
    dialog((d.pack==null?cats[d.c][0]:'第 '+pad(d.pack+1)+' 组 · 第 '+(d.p+1)+' 题')+' · '+names[q.type][1],gradeBlock(q,d,false)+btn('visit-'+d.g+'-'+d.c+(d.pack==null?'':'-'+d.pack),'前往这道题','primary'));return
  }
  if(act==='visit'){if(modal.open)modal.close();visitOriginal(i,+z,pos==null?undefined:+pos);return}
  if(['practice','history','saved','summary'].includes(act)){view=act;filter='all';render();return}
  if(act==='filter'){filter=n;render(false);return}
  if(act==='tab'){goto(state.g,i);return}
  if(act==='mark'){
    const k=taskKey(),has=state.saved.includes(k);
    state.saved=has?state.saved.filter(x=>x!==k):[...state.saved,k];
    target.classList.toggle('marked',!has);
    target.title=has?'收藏本题':'取消收藏';
    target.setAttribute('aria-label',target.title);target.setAttribute('aria-pressed',String(!has));
    toast(has?'已取消收藏':'已收藏到错题本');save();return;
  }
  if(act==='shuffle'||act==='newgroup'){nextGroup(act==='shuffle');return}
  if(act==='next'){nextItem();return}
  if(act==='step'){
    const run=runAt(state.g,i);
    if(view==='summary'&&run?.items[+z]!=null){
      const d=state.hist[run.items[+z]];
      dialog(cats[i][0]+' · 第 '+(+z+1)+' 题 · 本轮计分',gradeBlock(query(d.g,i),d,false)+btn('visit-'+d.g+'-'+i+'-'+state.g,'前往这道题','primary'));
    }else goto(state.g,i,+z);
    return
  }
  if(act==='restart'){askRestart();return}
  if(act==='restartNow'){modal.close();restartSection();return}
  if(act==='cancelRetry'){clearAttempt(key());render();return}
  if(act==='option'&&!result()){
    state.drafts[key()]=i;document.querySelectorAll('.option').forEach((el,j)=>{el.classList.toggle('selected',i===j);el.setAttribute('aria-pressed',String(i===j))});update();return
  }
  if(['add','remove','clear'].includes(act)&&!result()){
    const arr=draft().slice();
    if(act==='add'&&!arr.includes(i))arr.push(i);
    if(act==='remove')arr.splice(i,1);
    state.drafts[key()]=act==='clear'?[]:arr;
    $('#question').innerHTML=sentence(query());update();return
  }
  if(act==='submit'){submit();return}
  if(act==='retry'){retry();return}
  if(act==='record'){if(rec)stopRecording();else beginRecording();return}
  if(act==='play'){toggleAudio();return}
  if(act==='speed'){
    const values=[1,1.25,1.5,.75];state.speed=values[(values.indexOf(state.speed)+1)%values.length];
    player.playbackRate=state.speed;
    $('#speed').textContent=(state.speed===1?'1.0':state.speed)+'×';save();return
  }
  if(act==='mute'){state.mute=!state.mute;player.muted=state.mute;$('#mute').innerHTML=ico(state.mute?'mute':'sound',19);save();return}
});
modal.addEventListener('click',e=>{if(e.target===modal&&e.clientX>=0){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});

function initPlayer(){
  player=$('#source');
  if(!player)return;
  player.playbackRate=state.speed;player.muted=state.mute;
  player.onloadedmetadata=player.ondurationchange=syncAudio;
  player.ontimeupdate=syncAudio;player.onended=syncAudio;
  player.onplay=()=>{const r=$('#replay audio')||$('.answerBox audio');if(r)r.pause();syncAudio()};
  player.onpause=syncAudio;
  const recorded=$('#replay audio')||$('.answerBox audio');
  if(recorded)recorded.onplay=()=>player?.pause();
  if(player.readyState)syncAudio();
}
function syncAudio(){
  if(!player||!$('#play'))return;
  const paused=player.paused;
  $('#play').innerHTML=ico(paused?'play':'pause',30);
  $('#play').setAttribute('aria-label',paused?'播放音频':'暂停音频');
  $('#pos').textContent=time(player.currentTime);
  const scrub=$('#scrub');
  if(Number.isFinite(player.duration)&&player.duration>0&&+scrub.max!==player.duration){
    scrub.max=player.duration;
    $('#duration').textContent=time(player.duration);
  }
  scrub.value=player.currentTime;
  const ratio=player.currentTime/(player.duration||+scrub.max);
  const bars=document.querySelectorAll('#wave i');
  bars.forEach((bar,i)=>bar.classList.toggle('played',i<ratio*bars.length));
}
async function toggleAudio(){
  if(!player)return;
  if(!player.paused){player.pause();return}
  if(player.ended)player.currentTime=0;
  try{await player.play()}catch(e){if(e.name!=='AbortError')toast('音频加载失败，请检查网络后重新播放。')}
}
function stopMedia(){
  if(player){
    player.onloadedmetadata=player.ondurationchange=player.onpause=player.ontimeupdate=player.onplay=player.onended=null;
    player.pause();player=null;
  }
  document.querySelectorAll('audio').forEach(a=>a.pause());
  if(rec)stopRecording();
}
function stopRecording(){
  const r=rec;
  if(!r)return;
  r.stop=true;
  clearInterval(r.clock);endVoice(r);
  try{r.recognizer?.stop()}catch{}
  if(r.recorder&&r.recorder.state!=='inactive')r.recorder.stop();
  if(r.stream)r.stream.getTracks().forEach(tr=>tr.stop());
  rec=null;
  if(!$('#record'))return;
  $('#record').classList.remove('live');
  $('#record').innerHTML=ico('speak')+'重新录音';
  $('#essay').readOnly=false;
  $('#recMsg').textContent=r.received?'请听录音校对转写，修改识别错误后再提交。':'请回放录音，在下方输入你实际说出的英文，再提交评分。';
  update();
}
async function beginRecording(){
  let err='当前浏览器无法录音，请在允许麦克风的浏览器打开，或直接输入英文。';
  const r={k:key(),received:false,stream:null,stop:false,chunks:[]};
  try{
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error();
    document.querySelectorAll('audio').forEach(a=>a.pause());
    rec=r;update();
    $('#record').innerHTML=ico('close')+'取消';
    $('#recMsg').textContent='请允许浏览器使用麦克风。';
    r.stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(rec!==r||r.stop){r.stream.getTracks().forEach(t=>t.stop());return}
    r.recorder=new MediaRecorder(r.stream);
    r.recorder.ondataavailable=e=>{if(e.data.size)r.chunks.push(e.data)};
    r.recorder.onstop=()=>{
      if(!r.chunks.length)return;
      const sound=new Blob(r.chunks,{type:r.recorder.mimeType||r.chunks[0].type});
      if(playbacks[r.k])URL.revokeObjectURL(playbacks[r.k]);
      playbacks[r.k]=URL.createObjectURL(sound);
      if(r.k===key()&&$('#replay')){
        $('#replay').innerHTML='<audio controls src="'+playbacks[r.k]+'"></audio>';
        $('#replay audio').onplay=()=>player?.pause();
      }
    };
    r.recorder.onerror=()=>{if(r===rec){stopRecording();$('#recMsg').textContent='录音中断，请重试或直接输入英文。'}};
    r.recorder.start();watchVoice(r);delete micStats[key()];
    if(playbacks[key()]){URL.revokeObjectURL(playbacks[key()]);delete playbacks[key()]}
    state.drafts[key()]='';$('#essay').value='';$('#count').textContent='0 词';update();
    $('#replay').innerHTML='';
    $('#record').innerHTML=ico('stop',18)+'结束录音';
    $('#record').classList.add('live');
    $('#recTime').textContent='00:00';$('#essay').readOnly=true;
    const start=Date.now();
    r.clock=setInterval(()=>{
      const secs=(Date.now()-start)/1000;
      if($('#recTime'))$('#recTime').textContent=time(secs);
      if(secs>=120)stopRecording();
    },300);
    const Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition;
    const fallback=()=>{if(rec===r)$('#recMsg').textContent='正在录音，自动转写不可用。结束后请回听并输入英文。'};
    if(!Recognizer){fallback();return}
    try{
      r.recognizer=new Recognizer();
      const engine=r.recognizer;
      engine.lang='en-US';engine.continuous=true;engine.interimResults=true;
      const input=$('#essay');
      r.previous=input.value;
      engine.onresult=evt=>{
        if(!input.isConnected||(rec&&rec!==r)||r.k!==key()||result()||(r.stop&&input.value!==r.previous))return;
        let text='';
        for(let i=0;i<evt.results.length;i++)text+=evt.results[i][0].transcript+' ';
        if(!text.trim())return;
        r.received=true;r.previous=text.trim();input.value=r.previous;
        state.drafts[key()]=input.value;$('#count').textContent=words(input.value).length+' 词';update();
        if(r.stop)$('#recMsg').textContent='请听录音校对转写，修改识别错误后再提交。';
      };
      engine.onerror=fallback;
      engine.onend=()=>{if(rec===r)$('#recMsg').textContent='录音仍在继续，自动转写已结束。提交前请补全内容。'};
      engine.start();
      $('#recMsg').textContent='正在录音并尝试英文转写。请使用自然语速。';
    }catch{fallback()}
  }catch(e){
    if(e.name==='NotAllowedError')err='麦克风权限未开启。可在浏览器中允许麦克风，或直接输入英文。';
    if(e.name==='NotFoundError')err='没有检测到麦克风，可直接输入英文。';
    if(rec===r)stopRecording();
    if($('#recMsg')&&key()===r.k){$('#record').innerHTML=ico('speak')+'开始录音';$('#recMsg').textContent=err}
  }
}
// Raw microphone samples stay in this page. Only the assessment text is saved.
const micStats={};
function watchVoice(r){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  try{
    const ctx=r.ctx=new Context();
    const src=ctx.createMediaStreamSource(r.stream);
    const monitor=ctx.createAnalyser();monitor.fftSize=2048;
    src.connect(monitor);
    const f=new Float32Array(monitor.fftSize);
    r.levels=[];
    const start=performance.now();
    ctx.resume().catch(()=>{});
    r.listen=setInterval(()=>{
      if(ctx.state!=='running')return;
      monitor.getFloatTimeDomainData(f);
      let x=0;for(let v of f)x+=v*v;
      r.levels.push([(performance.now()-start)/1000,Math.sqrt(x/f.length)]);
    },80);
  }catch{}
}
function endVoice(r){
  clearInterval(r.listen);
  try{r.ctx?.close().catch(()=>{})}catch{}
  if(r.levels?.length>12)micStats[r.k]=speechProfile(r.levels);
}
function speechProfile(rows){
  const sorted=rows.map(x=>x[1]).sort((a,b)=>a-b),peak=sorted[Math.floor(.95*rows.length)],floor=sorted[Math.floor(.08*rows.length)];
  if(peak<.0035)return {msg:'录音音量很低。请回听确认能听清说话声，必要时把麦克风移近一些。'};
  if(floor>peak*.6)return {msg:'背景声与人声不易区分。请回听检查环境噪声，再决定是否重录。'};
  const active=rows.filter(r=>r[1]>Math.max(.0035,peak*.105,floor*2.5));
  if(active.length<7)return null;
  const pauses=[];
  for(let i=1;i<active.length;i++){
    if(active[i][0]-active[i-1][0]>1.24)pauses.push(Math.floor(active[i-1][0]));
  }
  if(rows.some((r,i)=>i>0&&r[0]-rows[i-1][0]>.45))return null;
  return {secs:active[active.length-1][0]-active[0][0],pauses};
}
function voiceAdvice(info,q,a){
  if(!info)return '';
  if(info.msg)return info.msg;
  let msg='首尾有效声音相隔约 '+info.secs.toFixed(1)+' 秒。';
  if(q.type==='interview'&&info.secs>=8){
    const rate=Math.round(words(a).length*60/info.secs);
    if(rate>=35&&rate<275)msg+='按转写估计每分钟约 '+rate+' 词。';
    else msg+='转写长度与录音时长可能不匹配，请先核对文字。';
  }
  if(info.pauses.length){
    msg+='约 '+info.pauses.length+' 处停顿超过 1.2 秒。请从 '+info.pauses.slice(0,3).map(time).join('、')+' 附近回听，试着将停顿放在意群之间。';
  }else msg+='未检测到明显的长停顿。可回听检查重读词和句末辅音。';
  return msg;
}

const HOME_SHARE=practiceHome;
const shareIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="12" r="3.1"/><circle cx="18" cy="5" r="3.1"/><circle cx="18" cy="19" r="3.1"/><path d="M9 10.5 15 6.5M9 13.5l6 4"/></svg>';
const shareIndex=Number(new URLSearchParams(location.search).get('set'));
const linkedGroup=Number.isInteger(shareIndex)&&shareIndex>=1&&shareIndex<=ROUND_PLAN.length&&state.g!==shareIndex-1;
if(linkedGroup)state.g=shareIndex-1;
if(linkedGroup||!state.skills.includes(state.c)||selectedFromLink.length&&savedSkills.join()!==state.skills.join()){
  state.c=firstOpen(state.g);state.p=firstBlank(state.g,state.c);
}
if(!Number.isInteger(state.p)||itemId()==null||!runAt()&&state.drafts[key()]==null)state.p=firstBlank(state.g,state.c);
const skillParam=(skills=state.skills)=>skills.map(i=>shortSkills[i]).join('');
const shareUrl=(n=0,skills=state.skills)=>HOME_SHARE+'?'+(n?'set='+n+'&':'')+'skills='+skillParam(skills);

function changeLink(){
  if(location.protocol!=='https:'&&location.protocol!=='http:')return;
  try{window.history.replaceState(null,'',location.pathname+'?set='+(state.g+1)+'&skills='+skillParam())}catch{}
}
if(typeof modal.showModal!=='function'){
  modal.classList.add('fallback');
  modal.showModal=()=>{modal.setAttribute('open','');modal.open=true};
  modal.close=()=>{modal.removeAttribute('open');modal.open=false;modal.classList.remove('sharing')};
}
modal.addEventListener('close',()=>modal.classList.remove('sharing'));
$('#share').innerHTML=shareIcon+(webShare?'分享':'打卡');
if(!webShare)$('#share').setAttribute('aria-label','分享本机成绩卡');
if(onlineBoard&&window.FOURBEAT_ICP){
  const f=$('#filing'),a=document.createElement('a');
  a.textContent=window.FOURBEAT_ICP;a.href='https://beian.miit.gov.cn/';
  a.rel='noopener';a.target='_blank';f.appendChild(a);f.hidden=false;
}
function sharePanel(single){
  player?.pause();
  if(!webShare){scoreCard();return}
  const n=single?state.g+1:0;
  const challenge=view==='board'&&boardScope==='same'&&single;
  const skills=challenge?(boardMetric==='overall'?allSkills:[metricKeys.indexOf(boardMetric)]):state.skills;
  const link=shareUrl(n,skills);
  modal.classList.add('sharing');
  dialog('分享给微信好友',`<div class="shareTabs">${btn('shareAll','整套练习',single?'':'chosen','aria-pressed="'+!single+'"')}${btn('shareOne','第 '+pad(state.g+1)+' 组',single?'chosen':'','aria-pressed="'+single+'"')}</div>
  ${linkPoster(link,n?'第 '+pad(n)+' 组挑战':'托福自由练习',included(skills))}
  <p class="wechatGuide">${shareGuide("邀请朋友练"+included(skills))}</p>
  <div id="sharebox"><input id="shareurl" aria-label="练习链接" value="${esc(link)}" spellcheck="false" readonly>${btn('copyShare','复制链接','primary','id="copyLink"')}</div>
  <p class="privacyLine" id="sharestatus" aria-live="polite">只分享题目，不包含你的作答、录音或分数。</p>`);
  $('#shareurl').onclick=e=>{e.target.select();e.target.setSelectionRange(0,link.length)};
}
async function copyShare(){
  const input=$('#shareurl'),msg=$('#sharestatus');
  const text=input.value;
  let ok=false;
  try{await navigator.clipboard.writeText(text);ok=true}catch{}
  if(!ok){
    input.focus();input.select();input.setSelectionRange(0,text.length);
    try{ok=document.execCommand('copy')}catch{}
  }
  if(!input.isConnected)return;
  if(ok){
    $('#copyLink').textContent='已复制';
    msg.textContent='已复制，可以粘贴到微信聊天中。';
  }else msg.textContent='请长按上方已选中的网址，选择复制。';
}


setupBoard();
