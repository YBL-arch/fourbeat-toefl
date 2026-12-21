"use strict";
const words = s => (String(s??'').toLowerCase().replace(/[’‘]/g,"'").match(/[a-z0-9]+(?:'[a-z]+)*/g)||[]);
const fullWord = q => q.passage.match(/\{\{(.*?)\}\}/)[1];
const letters="ABCD";
function norm(s){
  return words(s).map(w=>({"can't":"cannot","won't":"will not","i'm":"i am","it's":"it is","that's":"that is","there's":"there is","what's":"what is","let's":"let us","cannot":"cannot"}[w]||w.replace(/n't$/," not").replace(/'ll$/," will").replace(/'re$/," are").replace(/'ve$/," have"))).join(" ").split(" ").filter(Boolean);
}
function alignment(target,answer){
  const a=norm(target),b=norm(answer).slice(0,200);
  const d=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i?j?0:i:j));
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!==b[j-1]));
  }
  let i=a.length,j=b.length,miss=[],extra=[],sub=[];
  while(i||j){
    if(i&&j&&a[i-1]===b[j-1]){i--;j--}
    else if(i&&j&&d[i][j]===d[i-1][j-1]+1){sub.unshift(a[--i]+'（你说的是 '+b[--j]+'）')}
    else if(i&&d[i][j]===d[i-1][j]+1){miss.unshift(a[--i])}
    else {extra.unshift(b[--j])}
  }
  return {miss,sub,extra,score:Math.max(0,Math.round(100*(1-d[a.length][b.length]/a.length)))};
}
function hits(keys,str){
  return [...new Set(keys.map(k=>words(k).join(' ')))].filter(k=>k&&(' '+str+' ').includes(' '+k+(k.length<4?' ':'')));
}
function blanksFor(q){
  return Array.from(q.passage.matchAll(/\{\{(.*?)\}\}/g),([_,word],i)=>{
    const prefix=q.prefixes[i];
    return {word,prefix,suffix:word.slice(prefix.length),hint:q.hints[i]};
  });
}
function markBlanks(q,values){
  return blanksFor(q).map(({word,prefix,suffix,hint},i)=>{
    const input=String(values[i]??'').trim().toLowerCase();
    const right=input===word.toLowerCase()||input===suffix.toLowerCase();
    const guess=right?word:!input?'未填':input.startsWith(prefix.toLowerCase())&&input.length>suffix.length?input:prefix+input;
    return {word,prefix,suffix,hint,right,guess};
  });
}
function scoreAnswer(q,a){
  if(q.type==='cloze'&&q.prefixes){
    const marks=markBlanks(q,a),n=marks.length,missed=marks.filter(x=>!x.right);
    const score=Math.round((1-missed.length/n)*100);
    return {score,head:'补对 '+(n-missed.length)+' / '+n+' 个词',notes:[q.why],
      focus:missed.length?'重做时先检查 '+missed.slice(0,3).map(x=>x.word).join('、')+'。'+q.tip:q.tip};
  }
  if(q.choices){
    const yes=q.answer===a;
    return {score:yes?100:0,head:yes?"回答正确":'正确选项是 '+letters[q.answer],notes:[...(!yes?['你选了 '+letters[a]+'。'+q.traps[a].replace(/^[A-D]\s*[：:、.．]?\s*/,'')]:[]),q.why],focus:q.tip};
  }
  if(q.type==='cloze'){
    const w=fullWord(q),val=a.toLowerCase().trim(),correct=w.toLowerCase(),right=val===correct||val===correct.slice(q.prefix.length);
    const guess=val.startsWith(q.prefix.toLowerCase())?val:q.prefix+val;
    let diff=0;
    while(guess[diff]===correct[diff]&&diff<correct.length)diff++;
    return {score:right?100:0,head:right?'拼写正确':'完整单词是 '+w,notes:[...(!right?['你填成了 '+guess+'。从第 '+(diff+1)+' 个字母开始核对，需补的部分是 '+w.slice(q.prefix.length)+'。']:[]),q.why],focus:q.tip};
  }
  if(q.type==='sentence'){
    const user=a.map(i=>q.parts[i]).join(' '),target=q.parts.join(' '),ok=words(user).join(' ')===words(target).join(' ');
    const n=a.findIndex((v,i)=>q.parts[i]!==q.parts[v]);
    return {score:ok?100:0,head:ok?'组句正确':'再检查一下语序',notes:[...(!ok?['与参考语序的第一处差异在第 '+(n+1)+' 块。你选了 “'+q.parts[a[n]]+'”，这里应放 “'+q.parts[n]+'”。']:[]),q.why],sample:target+q.end,focus:q.tip};
  }
  if(q.type==='repeat'){
    const {score,miss,extra,sub}=alignment(q.prompt,a);
    let info=[];
    if(miss.length)info.push('漏掉了 '+miss.join('、')+'。');
    if(sub.length)info.push('需要核对 '+sub.join('、')+'。');
    if(extra.length)info.push('多出了 '+extra.slice(0,10).join('、')+(extra.length>10?' 等词':'')+'。');
    if(!info.length)info.push('转写和原句的词序一致。回听录音，再检查词尾和句子重音是否清晰。');
    const f=miss.find(w=>/^(the|a|an|at|of|for|to|in|out|is|are|and|on|by|with|before|after|from|will|can|has|have|that)$/.test(w));
    return {score,head:score===100?'逐词匹配成功':'复述对照',notes:info,focus:(f?'先把弱读词 “'+f+'” 和它后面的词连在一起练。':'')+q.tip,sample:q.prompt};
  }
  return gradeOpen(q,a);
}
function gradeOpen(q,a){
  const email=q.type==='email',oral=q.type==='interview';
  const w=words(a),n=w.length,s=w.join(' '),uniq=new Set(w).size,notes=[],metrics=[],checks=[];
  let focus='',cap=100;
  function hint(t){if(!focus)focus=t;}
  function add(name,num,max){metrics.push([name,Math.round(Math.min(max,Math.max(0,num))),max]);}
  let found=[];
  if(email){
    const foundBy=q.points.map(pt=>hits(pt.keys,s));
    q.points.forEach((pt,i)=>checks.push([pt.label,foundBy[i].length?'识别到 '+foundBy[i].slice(0,3).join('、'):'未识别到相关表达']));
    const missing=q.points.filter((pt,i)=>!foundBy[i].length);
    found=foundBy.flat();
    add('任务要点',15*(3-missing.length),45);
    if(missing.length){
      notes.push('还有 '+missing.length+' 个要点未识别到相关表达。请对照 “'+missing.map(p=>p.label).join('” 和 “')+'”。');
      hint('先用一句完整英文回应 “'+missing[0].label+'”，加上必要的时间、对象或原因。');
    } else notes.push('检测到三项任务的相关表达。核对每一项是否都说明了具体内容。');
    const greet=/\b(dear|hi|hello|greetings|good morning|good afternoon)\b/.test(s);
    const polite=/\b(could|would|please|appreciate|grateful|wondering|kindly|may i|thank|sorry)\b/.test(s);
    const end=/\b(sincerely|regards|best|thanks|thank you|cheers|yours|respectfully|warmly)\b/.test(s.slice(-144));
    add('邮件语气',(+greet+ +end+ +polite)*5,15);
    const absent=[!greet&&'开头称呼',!polite&&'礼貌请求或致谢',!end&&'结束语'].filter(Boolean);
    if(absent.length)notes.push('可补上'+absent.join('、')+'。');
    add('内容展开',20*Math.min(n/72,uniq/35),20);
  }else{
    found=hits(q.keywords,s);
    add('主题关联',Math.min(30,found.length*10),30);
    if(found.length<2){
      notes.push('题目相关词识别较少。先核对第一句是否正面回答了问题，再看有没有偏题。');
      hint('先直接回应问题，再从一个具体经历展开。可参考题目中的 '+q.keywords.slice(0,3).join('、')+' 等关键词。');
      cap=found.length===0?35:70;
    }
    const reason=/\b(because|since|so|as a result|why|reason|means|helps?|allows?|makes?|benefit|due to|lead[s]? to|enables?|in order to|consequently|therefore|that's why|that way|which is|which can|otherwise|if|by doing|this way|so that|can reduce|can improve)\b/.test(s);
    const ex=/\b(for (example|instance)|such as|imagine|suppose|like|when|once|last|recently|one time|one day|at work|at school|on campus|my (team|friend|class|school|project|job|first|own)|in my|during|yesterday|i remember|i used|years? ago|specifically|in particular|consider|this happened|i had|in 20\d\d|\d+)\b/.test(s);
    add('理由与例子',(+reason+ +ex)*15,30);
    checks.push(['因果说明',reason?'检测到因果线索，检查理由能否支持主张。':'暂未识别到理由。'],['具体例子',ex?'检测到举例线索，检查是否写清了结果。':'暂未识别到实例。']);
    if(reason&&ex)notes.push('回答里有解释和举例的线索。请核对例子的结果能否直接支持你的观点。');
    if(!reason){notes.push('没有明显的因果表达。可以加一句解释，说明这个选择为什么有效。');hint('在观点后补上 because 从句，具体说明它带来的结果。')}
    if(!ex){notes.push('暂未识别出具体情境或例证。');hint('补一件你经历过的事，交代谁做了什么，以及结果怎样。')}
    add('内容展开',20*Math.min(n/(oral?55:100),uniq/(oral?28:46)),20);
    if(!oral&&n<100)notes.push('还差 '+(100-n)+' 词达到本练习建议的 100 词。优先补例证或解释影响。');
  }
  if(found.length&&!email)notes.unshift('识别到的相关表达有 '+found.slice(0,5).join('、')+'。');
  if(n<(oral?32:email?45:75)){
    notes.push('目前只有 '+n+' 词，内容较短。');
    cap=Math.min(cap,n<7?15:n<16?32:58);
  }
  const variety=uniq/Math.max(1,n);
  const form=/\b(a|an|the|to|it|of|in|i|my|our|us|you|and|or|is|am|was|are|were|have|with|me|for|by|on|who|at|this|that|there|they|he|she|can|should|would|could|will|their|which|we|has)\b/g;
  if(oral){
    const fillers=(s.match(/\b(um|uh|erm|er|you know|i mean)\b/g)||[]).length;
    add('用词与重复',20*Math.min(1,variety/.58,uniq/24)-Math.min(12,fillers*2),20);
    if(fillers>1)notes.push('转写中检测到 '+fillers+' 处填充语。试着在句间静默半秒再接下一句。');
  }else{
    const stops=(a.match(/[.!?](?=\s|$)/g)||[]).length;
    const issue=/\b(i|we|they|you) is\b|\b(he|she|it) (are|have|do)\b|\bi are\b|\bpeople is\b|\bcan to\b|\bwould to\b|\bmore better\b|\bshould to\b|\bmust to\b/i.exec(a);
    const lowI=/\bi\b/.test(a);
    add('书写与用词',Math.min(10,10*variety/.55,uniq/3)+Math.min(stops*2.5,10)-(issue?4:0)-(lowI?2:0),20);
    if(issue)notes.push('检查 “'+issue[0]+'” 附近的主谓一致或动词形式。');
    if(lowI)notes.push('人称代词 I 需要大写。');
    if(stops<2||n/Math.max(1,stops)>37)notes.push('检查句号和问号。试着将最长的一句拆成观点和解释两句。');
  }
  const source=words([q.prompt,q.context||'',...(q.peers||[]).map(p=>p.text),...(q.points||[]).map(p=>p.label)].join(' ')).join(' ');
  const copied=w.slice(0,-4).filter((_,i)=>source.includes(w.slice(i,i+5).join(' '))).length;
  if((copied/Math.max(n-4,1)>.46&&n>6)||(n>9&&words(q.model).join(' ').includes(s))){
    cap=Math.min(cap,25);notes.unshift('回答与题干、同学发言或示例有较大重合。请用自己的语言另举一个例子。');focus='只保留必要的主题词，换一个你自己的场景重新作答。';
  }
  if(!n||!/[a-z]/i.test(a)||(s.match(form)||[]).length<Math.max(1,n*.06)||variety<.25){
    cap=Math.min(cap,n<3||!/[a-z]/i.test(a)?0:20);
    notes.unshift('未检测到足够的英文句子，或重复比例过高。请检查输入和转写。');
    focus='先写出有主语和谓语的完整英文句子。不要反复堆叠单词。';
  }
  const raw=metrics.reduce((t,m)=>t+m[1],0),score=Math.min(raw,cap);
  if(score<raw)notes.push('因篇幅、主题关联、重复或原创性检查，练习分上限调整到 '+cap+' 分。');
  return {score,head:score>=85?'主要要点覆盖较好':'有几处可以再展开',notes,focus:focus||q.tip,extra:focus?q.tip:'',metrics,checks,sample:q.model};
}

