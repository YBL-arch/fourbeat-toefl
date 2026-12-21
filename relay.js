'use strict';
// Group relay. Parse explicit opt-in punch-card lines locally, never whole chat histories.
function relayLine(alias,day,marks){
  return '【四练 '+day+'】'+alias+' '+marks.map((x,i)=>'听说读写'[i]+(x??'-')).join(' ');
}
function relayParse(input,day){
  const scores=new Map();
  let matched=0;
  const pattern=/【四练\s*(\d{4}-\d\d-\d\d)】\s*([\u3400-\u9fffA-Za-z0-9_]{2,10})\s+听(-|\d{1,3})\s+说(-|\d{1,3})\s+读(-|\d{1,3})\s+写(-|\d{1,3})(?=$|[\s，。；！,;!])/gu;
  for(const hit of input.matchAll(pattern)){
    const [,date,name,...values]=hit;
    if(date!==day||values.every(v=>v==='-')||values.some(v=>+v>100))continue;
    const best=scores.get(name)||[null,null,null,null];
    values.forEach((v,i)=>{if(v!=='-')best[i]=Math.max(best[i]??0,+v)});
    scores.set(name,best);
    matched++;
  }
  return {scores,matched};
}
function relaySort(scores,index){
  const rows=[];
  for(const [name,values] of scores){
    const score=index===-1?(values.includes(null)?null:Math.round(values.reduce((a,b)=>a+b,0)/4)):values[index];
    if(score!==null)rows.push({name,score});
  }
  rows.sort((a,b)=>b.score-a.score);
  rows.forEach((r,i)=>{r.rank=i&&r.score===rows[i-1].score?rows[i-1].rank:i+1});
  return rows;
}
function relayName(){
  if(!state.punchAlias){state.punchAlias=userAlias();save()}
  return state.punchAlias;
}
function aliasEdit(){
  const n=$('#relayAlias').value.trim();
  const valid=/^[\u3400-\u9fffA-Za-z0-9_]{2,10}$/u.test(n);
  $('#copyLink').disabled=!valid;
  $('#sharestatus').textContent=valid?'发到群里后，可复制多条打卡文字生成接龙榜。':'昵称需为 2 至 10 个汉字、字母、数字或下划线。';
  $('#shareurl').value=valid?relayLine(n,boardDay(),dailyBest()):'';
  if(valid){state.punchAlias=n;save()}
}
function showRelay(){
  dialog('群接龙榜',`<div class="relayForm">
   <p>把大家通过“复制成绩”发出的打卡文字粘贴到这里，每条一行。仅统计北京时间 ${boardDay()} 的成绩。</p>
   <textarea id="relayInput" rows="4" maxlength="30000" spellcheck="false" aria-label="打卡文字汇总" placeholder="粘贴今天的打卡文字，保留【四练 日期】开头"></textarea>
   <div class="relayTools">${btn('insertMine','加入我的成绩','outline',markCount(dailyBest())?'':'disabled')}${btn('calcRelay','生成榜单','primary')}</div>
   <p id="relayMsg" class="small" role="status">同昵称合并，各科只取最高分。用不同昵称避免重名。粘贴内容仅在本次窗口处理，无服务器复核。</p>
   <div id="relayResult"></div></div>`);
  modal.addEventListener('close',()=>{if($('#relayInput'))$('#relayInput').value='';if($('#relayResult'))$('#relayResult').replaceChildren()},{once:true});
}
function relayAction(act,n){
  if(act==='relay'){showRelay();return true}
  if(!['insertMine','calcRelay','relayRank'].includes(act))return false;
  const input=$('#relayInput'),msg=$('#relayMsg'),result=$('#relayResult');
  if(act==='insertMine'){
    const line=relayLine(relayName(),boardDay(),dailyBest());
    if(!input.value.split('\n').includes(line))input.value=(input.value.trim()+'\n'+line).trim();
  }
  const {scores,matched}=relayParse(input.value,boardDay());
  msg.textContent=matched?'识别到 '+matched+' 条今日记录，合计 '+scores.size+' 人。同分并列，成绩由群友自报。':'没有识别到今日记录。请粘贴当天通过“复制成绩”生成的完整文字。';
  if(!matched){result.replaceChildren();return true}
  const labels=['综合','听力','口语','阅读','写作'];
  const tables=labels.map((_,i)=>relaySort(scores,i-1));
  const selected=act==='relayRank'?Number(n):tables.findIndex(rows=>rows.length);
  const rows=tables[selected];
  const buttons=labels.map((name,i)=>btn('relayRank-'+i,'<span>'+name+'</span><b>'+tables[i].length+' 人</b>','metricTab','aria-pressed="'+(selected===i)+'"')).join('');
  const lines=rows.map(r=>'<tr><td><span class="place p'+(r.rank<=3?r.rank:0)+'">'+r.rank+'</span></td><td>'+esc(r.name)+'</td><td><strong>'+r.score+'</strong></td></tr>').join('');
  result.innerHTML='<div class="metricGrid">'+buttons+'</div>'+(rows.length?'<table class="ranking"><thead><tr><th>排名</th><th>昵称</th><th>'+labels[selected]+'分</th></tr></thead><tbody>'+lines+'</tbody></table>':'<p class="small">'+(selected===0?'完成四科才计入综合榜。':'该科暂无打卡。')+'</p>');
  return true;
}
