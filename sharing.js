'use strict';
// Always start with the current directory. Never copy login params, fragments or tokens.
const webShare = location.protocol==='http:'||location.protocol==='https:';
const onlineBoard = webShare && window.FOURBEAT_ONLINE===true;
const practiceHome = webShare ? new URL('./',location.href).href : '';
const practiceId = webShare ? new URL(practiceHome).pathname : 'file';
const privatePreview = webShare && /^(localhost|127\..*|0\.0\.0\.0|\[::1\])$/i.test(location.hostname);
function linkPoster(link,title,subtitle){
  if(privatePreview)return '<p class="chooseHint">本机测试网址仅供本机查看。部署后用正式域名打开，就会生成对应二维码。</p>';
  try{
    const src=window.fourbeatShareCard(link,title,subtitle);
    return '<a class="cardLink" download="Fourbeat.png" href="'+src+'" aria-label="保存二维码海报"><img class="poster" alt="Fourbeat 练习分享二维码" src="'+src+'"></a>';
  }catch{return '<p class="chooseHint">本次未生成海报，请直接复制下方链接。</p>'}
}
function shareGuide(action){
  return privatePreview?'此链接只适用于当前设备。':'可复制链接'+esc(action)+'。有海报时也可长按保存。';
}
function personalStrip(title,progress){
  return '<div class="rankStrip"><span class="miniCup">'+ico('cup',22)+'</span><div><b>'+esc(title)+'</b><p>'+esc(progress)+' · 本机记录</p></div>'+btn('scoreCard','生成打卡图','outline')+'</div>';
}
function personalScreen(){
  const prev=boardScope==='previous',day=cnDate(boardNow()-(prev?86400000:0));
  const marks=dailyBest(null,day),n=markCount(marks),score=overall(marks);
  const label=prev?'昨日':'今日';
  const nav=[['today','今日'],['previous','昨日']].map(([a,t])=>btn('scope-'+a,t,boardScope===a?'chosen':'','aria-pressed="'+(boardScope===a)+'"')).join('');
  const title=score!==null?label+'综合 '+score+' 分':n?label+'已完成 '+n+' / 4 科':(prev?'昨日未完成整轮练习':'今天，从一科开始');
  const progress=prev?'回看昨天各科的最佳表现。':n===4?'四科已完成，可以换组挑战更高分。':n?'再完成'+cats.filter((_,i)=>marks[i]===null).map(c=>c[0]).join('、')+'即可得到综合分。':'听力、阅读各 6 题，口语、写作各 3 题。完成一科即可生成成绩卡。';
  const actions=prev?btn('scope-today','回到今天','primary'):btn('skills','选择科目','primary')+(n?btn('scoreCard','生成打卡图','link'):'');
  const rows=cats.map(([zh,en,ic],i)=>{
    const count=state.rounds.filter(r=>r.c===i&&isBoardRound(r,day)).length;
    return ' <div class="perRow">'+ico(ic,23)+'<b>'+zh+'</b><span>'+(count?'完成 '+count+' 轮':'未完成整轮')+'</span><strong>'+(marks[i]??'—')+'</strong>'+(prev?'':btn('race-'+i,count?'再练':'去练','outline'))+'</div>';
  }).join('');
  return `<section class="boardPane"><div class="topic"><div><h1>本机成绩</h1><span class="boardDate">${day} · 北京时间</span></div><div class="modeTabs">${nav}</div></div>
  <div class="boardHero"><div><h2>${title}</h2><p>${progress}</p><div class="heroBtns">${actions}</div></div>${trophy()}</div>
  <div class="streak">${ico('spark',17)}<span>${esc(streakMessage())}</span></div>
  <div class="card ranks"><div class="relayHeading"><h3>${label}各科最高分</h3>${prev?"":btn("relay","群接龙榜","outline")}</div>${rows}<p class="small">每轮听力、阅读各 6 题，口语、写作各 3 题。每科做完一轮后，按各题首次得分的平均值计分。单题重做只用于巩固，可以换组或重做整轮提高成绩。四科完成后，按各科当日最高分的平均值计算综合分，四舍五入到整数。</p><p class="small">北京时间 00:00 换榜。跨日后，未完成的科目需重新做完一轮。旧版单题记录保留在本机，不计入新榜。</p><p class="small">当前使用本机版。成绩仅存在这个浏览器，群友可分享打卡图，或点击“复制成绩”后发到群里，再用群接龙榜汇总。清除浏览器数据或换设备后，记录可能无法找回。</p></div></section>`;
}
function scoreCard(){
  player?.pause();
  const day=boardDay(),marks=dailyBest(),n=markCount(marks),total=overall(marks);
  if(!n){
    dialog('微信打卡',`<p>先完成一科，就能生成今日成绩卡。听力、阅读每轮各 6 题，口语、写作每轮各 3 题。卡片包含日期、已完成科目和各科最高分，不会显示答案或录音。</p><p>${webShare?"点击右上方“分享”即可邀请好友练习。":"可转发原始 HTML 文件邀请好友，建议先保存，再在电脑浏览器中打开。"}</p>${btn('close','去练习','primary')}`);
    return;
  }
  const text=relayLine(relayName(),day,marks);
  let art='';
  try{
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=1160;
    const ctx=canvas.getContext('2d');
    const ink='#282335',rose='#d92561',muted='#796779';
    const font='system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    const line=(s,x,y,size,color=ink,weight=600,align='left')=>{
      ctx.fillStyle=color;ctx.font=weight+' '+size+'px '+font;ctx.textAlign=align;ctx.fillText(String(s),x,y);
    };
    const box=(x,y,w,h,r,bg)=>{
      ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.fillStyle=bg;ctx.fill();
    };
    const grad=ctx.createLinearGradient(0,0,780,1140);
    grad.addColorStop(0,'#fff9ef');grad.addColorStop(1,'#ffd7e7');
    ctx.fillStyle=grad;ctx.fillRect(0,0,960,1160);
    [25,54,39,22].forEach((h,i)=>box(62+i*17,85-h/2,11,h,5,rose));
    line('Fourbeat',146,100,46,ink,800);line(day,894,99,34,muted,500,'right');
    line('今日托福打卡',62,234,76,ink,800);
    line(total===null?'已完成 '+n+' / 4 科':'四科综合 '+total+' 分',62,323,47,rose,700);
    for(let i=0;i<4;i++){
      const x=62+(i%2)*430,y=392+Math.floor(i/2)*260;
      box(x,y,404,234,32,'#ffffff');
      line(cats[i][0],x+36,y+72,40);
      line(cats[i][1],x+138,y+70,29,muted,500);
      line(marks[i]??'—',x+35,y+185,87,marks[i]===null?'#c5b7c2':rose,800);
      line(marks[i]===null?'未完成':'最高分',x+364,y+178,30,muted,500,'right');
    }
    line(streakMessage(),66,994,39,ink,700);
    line('北京时间  ·  本机练习成绩  ·  非 ETS 成绩',66,1081,31,muted,500);
    const src=canvas.toDataURL('image/png');
    art='<a class="cardLink" href="'+src+'" download="Fourbeat-'+day+'.png" aria-label="保存今日成绩卡"><img class="poster" src="'+src+'" alt="今日个人练习成绩"></a>';
  }catch{}
  dialog('我的打卡图',art+'<p class="wechatGuide">'+(art?'点图下载或长按保存，再发给微信好友。':'可直接复制下方成绩。')+'</p><label class="relayLabel">打卡昵称<input id="relayAlias" maxlength="10" autocomplete="off" value="'+esc(relayName())+'"></label><div id="sharebox"><input id="shareurl" readonly aria-label="打卡文字" value="'+esc(text)+'">'+btn('copyShare','复制成绩','primary','id="copyLink"')+'</div><p id="sharestatus" class="privacyLine" role="status">文字包含昵称和本机最高分，不含答案和录音。图片不带昵称。</p>'+(!onlineBoard?btn('relay','粘贴群友成绩，生成接龙榜','link relayLink'):''));
  modal.classList.add('sharing');$('#shareurl').onclick=e=>e.target.select();
}
