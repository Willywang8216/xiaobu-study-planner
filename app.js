(() => {
  'use strict';
  const KEY = 'little-steps-planner-v1';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const atNoon = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y,m-1,d,12); };
  const addDays = (s,n) => { const d=atNoon(s); d.setDate(d.getDate()+n); return dayKey(d); };
  const id = () => window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const pretty = s => { const d=atNoon(s); return `${d.getMonth()+1}/${d.getDate()}`; };
  const today = () => dayKey();
  const quizBank = [
    {id:'b1',q:'英文單字「essential」最接近哪個意思？',options:['必要的','偶然的','昂貴的','安靜的'],answer:'必要的'},
    {id:'b2',q:'如果 3x = 21，x 是多少？',options:['5','6','7','8'],answer:'7'},
    {id:'b3',q:'英文單字「improve」是什麼意思？',options:['改善','忽略','減少','借用'],answer:'改善'},
    {id:'b4',q:'下列哪個分數等於 0.5？',options:['1/2','1/3','1/4','2/3'],answer:'1/2'},
    {id:'b5',q:'植物行光合作用時，主要吸收哪種氣體？',options:['二氧化碳','氧氣','氮氣','氫氣'],answer:'二氧化碳'},
    {id:'b6',q:'英文單字「curious」最接近哪個意思？',options:['好奇的','疲倦的','生氣的','無聊的'],answer:'好奇的'},
    {id:'b7',q:'一個三角形的內角和是多少度？',options:['90 度','180 度','270 度','360 度'],answer:'180 度'},
    {id:'b8',q:'水在標準大氣壓下約幾度攝氏沸騰？',options:['0 度','50 度','100 度','150 度'],answer:'100 度'},
    {id:'b9',q:'英文單字「habit」是什麼意思？',options:['習慣','機會','問題','方向'],answer:'習慣'},
    {id:'b10',q:'12 和 18 的最大公因數是多少？',options:['3','4','6','9'],answer:'6'}
  ];
  function makePlan(title,subject,due,minutes,sample=false) {
    const start=today();
    let days=0, cursor=start;
    while(cursor<due && days<180){days++;cursor=addDays(cursor,1);}
    const available=days+1;
    const count=Math.min(available, Math.max(1,Math.ceil(minutes/30)));
    const base=Math.floor(minutes/count), remainder=minutes%count;
    const tasks=[];
    for(let i=0;i<count;i++) {
      const offset=count===1?0:Math.floor(i*(available-1)/(count-1));
      tasks.push({id:id(),date:addDays(start,offset),minutes:base+(i<remainder?1:0),done:false});
    }
    return {id:id(),title,subject,due,minutes,sample,tasks};
  }
  function initialState(){return {plans:[makePlan('英文單字小考','英文',addDays(today(),3),100,true),makePlan('數學習題練習','數學',addDays(today(),5),150,true),makePlan('自然科重點整理','自然',addDays(today(),6),90,true)],questions:[],quiz:null};}
  const MAX_IMPORT_BYTES=1024*1024;
  const validDate=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const [y,m,d]=s.split('-').map(Number),date=new Date(y,m-1,d,12);return date.getFullYear()===y&&date.getMonth()===m-1&&date.getDate()===d;};
  const validText=(s,max)=>typeof s==='string' && s.trim() && s.length<=max;
  function validateData(x){
    if(!x||typeof x!=='object'||!Array.isArray(x.plans)||!Array.isArray(x.questions)) throw new Error('資料格式不正確');
    const planIds=new Set(),taskIds=new Set(),questionIds=new Set();
    const unique=(set,value)=>{if(set.has(value))throw new Error('資料含有重複識別碼');set.add(value);};
    const plans=x.plans.map(p=>{
      if(!p||!validText(p.id,200)||!validText(p.title,60)||!validText(p.subject,20)||!validDate(p.due)||!Number.isFinite(p.minutes)||p.minutes<5||p.minutes>3000||!Array.isArray(p.tasks)||p.tasks.length===0)throw new Error('計畫資料不正確：至少需要一個小任務');
      unique(planIds,p.id);
      const tasks=p.tasks.map(t=>{
        if(!t||!validText(t.id,200)||!validDate(t.date)||t.date>p.due||!Number.isFinite(t.minutes)||t.minutes<=0||t.minutes>3000||typeof t.done!=='boolean')throw new Error('任務資料不正確');
        unique(taskIds,t.id);
        return {id:t.id,date:t.date,minutes:t.minutes,done:t.done};
      });
      if(Math.abs(tasks.reduce((total,t)=>total+t.minutes,0)-p.minutes)>1e-8)throw new Error('任務時間總和與計畫不一致');
      return {id:p.id,title:p.title,subject:p.subject,due:p.due,minutes:p.minutes,sample:Boolean(p.sample),tasks};
    });
    const questions=x.questions.map(q=>{if(!q||!validText(q.id,200)||!validText(q.q,120)||!validText(q.answer,80))throw new Error('題目資料不正確');unique(questionIds,q.id);return {id:q.id,q:q.q,answer:q.answer};});
    let quiz=null;
    if(x.quiz!=null){
      const q=x.quiz;
      if(typeof q!=='object'||!validDate(q.date)||!Array.isArray(q.items)||q.items.length!==5||!Number.isInteger(q.index)||q.index<0||q.index>5||!Number.isInteger(q.score)||q.score<0||q.score>5||typeof q.answered!=='boolean'||(q.index===5&&q.answered)||(q.answered&&(typeof q.correct!=='boolean'||typeof q.selected!=='string')))throw new Error('測驗資料不正確');
      for(const item of q.items){
        if(!item||!validText(item.id,200)||!validText(item.q,120)||!validText(item.answer,80)||(item.custom!==undefined&&typeof item.custom!=='boolean'))throw new Error('測驗題目不正確');
        if(!item.custom&&(!Array.isArray(item.options)||item.options.length<2||item.options.length>20||!item.options.every(option=>validText(option,80))||!item.options.includes(item.answer)))throw new Error('測驗選項不正確');
      }
      quiz=q;
    }
    return {plans,questions,quiz};
  }
  let data, storageNeedsRepair=false, hasStoredData=false, storageReadFailed=false, rawStoredData=null;
  try { const raw=localStorage.getItem(KEY); hasStoredData=raw!==null; rawStoredData=raw; if(raw!==null){data=validateData(JSON.parse(raw));}else{data=initialState();} } catch {data=initialState();storageNeedsRepair=true;storageReadFailed=!hasStoredData;}
  let storageFailed=false, activeView='home', openPlan=null, toastTimer, lastDay=today(), pendingImport=null;
  function save(force=false){if(storageNeedsRepair&&!force)return false;try{localStorage.setItem(KEY,JSON.stringify(data));storageFailed=false;storageNeedsRepair=false;return true;}catch{storageFailed=true;toast('儲存失敗，但仍可匯出目前資料。');return false;}}
  if(!hasStoredData&&!storageReadFailed)save();
  function storageWarning(){
    const warning=$('#storage-warning');
    if(!warning)return;
    const rawAction=rawStoredData!==null?'<button type="button" class="warning-link" id="export-raw-data">匯出原始資料</button>':'請稍後重新載入或檢查瀏覽器儲存權限。';
    if(storageNeedsRepair){warning.hidden=false;warning.innerHTML=`<strong>目前使用暫時資料，變更不會儲存。</strong><span>${storageReadFailed?'無法讀取瀏覽器中的資料。 '+rawAction:'既有資料無法解析，原始資料未被覆寫。 請先'+rawAction+'，再匯入有效備份；只有在確認取代對話框中同意後才會替換原始資料。'}</span>`;return;}
    if(storageFailed){warning.hidden=false;warning.innerHTML='<strong>目前使用暫時資料，變更不會儲存。</strong><span>瀏覽器拒絕寫入。請匯出目前資料，檢查儲存空間或權限後重新載入。</span>';return;}
    warning.hidden=true;warning.textContent='';
  }
  function toast(message){const t=$('#toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2800);}
  function checkDay(){const now=today();if(now!==lastDay){lastDay=now;if(data.quiz?.date!==now){data.quiz=null;save();}render();toast('日期已更新，這是今天的新進度。');}}
  function navigate(view){checkDay();activeView=view; $$('.view').forEach(el=>el.classList.toggle('active',el.id===`view-${view}`)); $$('[data-view]').forEach(el=>el.classList.toggle('active',el.dataset.view===view)); window.scrollTo({top:0,behavior:'smooth'}); render();}
  function allTasks(){return data.plans.flatMap(p=>p.tasks.map((t,i)=>({...t,plan:p,index:i+1,total:p.tasks.length})));}
  function renderHome(){
    const date=new Date(), weekdays=['日','一','二','三','四','五','六'];
    $('#date-day').textContent=pad(date.getDate()); $('#date-full').textContent=`${date.getFullYear()}.${pad(date.getMonth()+1)} · 週${weekdays[date.getDay()]}`;
    const tasks=allTasks().filter(t=>t.date===today()||(t.date<today()&&!t.done)).sort((a,b)=>a.date.localeCompare(b.date));
    const done=tasks.filter(t=>t.done).length, pct=tasks.length?Math.round(done/tasks.length*100):0;
    $('#progress-label').textContent=`${done} / ${tasks.length}`; $('#progress-percent').textContent=`${pct}%`; $('#progress-fill').style.width=`${pct}%`; $('#progress-fill').setAttribute('aria-valuenow',pct);
    $('#progress-copy').textContent=tasks.length?(done===tasks.length?'今天的任務都完成了，太棒了！':'每完成一件，離目標就更近一點。'):'今天還沒有安排，先休息一下吧。';
    $('#minutes-today').innerHTML=`${tasks.filter(t=>!t.done).reduce((n,t)=>n+t.minutes,0)}<span> 分鐘</span>`;
    $('#task-count').textContent=tasks.length;
    $('#quiz-card-status').textContent=data.quiz?.date===today()&&data.quiz.index>=5?`今日完成 ${data.quiz.score} / 5 題`:'準備好了嗎？';
    $('#today-list').innerHTML=tasks.length?tasks.map(t=>`<label class="task-row ${t.done?'done':''}"><input type="checkbox" data-task="${esc(t.id)}" ${t.done?'checked':''} aria-label="完成 ${esc(t.plan.title)} 第 ${t.index} 步" aria-checked="${t.done}"><span class="task-main"><span class="task-title">${esc(t.plan.title)} · 第 ${t.index} 步</span><span class="task-sub"><span class="tag">${esc(t.plan.subject)}</span>${t.date<today()?'補做 '+pretty(t.date):'截止 '+pretty(t.plan.due)}${t.plan.sample?' · 範例':''}</span></span><span class="task-time">◷ ${t.minutes} 分鐘</span></label>`).join(''):`<div class="empty">今天沒有待辦任務。<br>新增一個作業或考試，開始你的第一步。<button class="btn btn-dark" data-open-plan>＋ 新增計畫</button></div>`;
  }
  function renderPlans(){
    const plans=[...data.plans].sort((a,b)=>a.due.localeCompare(b.due));
    $('#plans-list').innerHTML=plans.length?plans.map(p=>{const completed=p.tasks.filter(t=>t.done).length,pct=Math.round(completed/p.tasks.length*100); return `<article class="plan-card"><div class="plan-top"><div><div class="plan-title">${esc(p.title)} ${p.sample?'<span class="tag">範例</span>':''}</div><div class="plan-meta">${esc(p.subject)} · 截止 ${esc(p.due)} · 共 ${p.minutes} 分鐘</div></div><button class="small-link danger" data-delete-plan="${esc(p.id)}">刪除</button></div><div class="plan-progress">${completed} / ${p.tasks.length} 個小任務完成 · ${pct}%</div><div class="plan-bar"><div style="width:${pct}%"></div></div><div class="plan-actions"><button class="small-link" data-toggle-plan="${esc(p.id)}">${openPlan===p.id?'收起任務 ↑':'查看所有任務 ↓'}</button></div>${openPlan===p.id?`<div class="plan-tasks">${p.tasks.map((t,i)=>`<label class="plan-task"><span><input type="checkbox" data-task="${esc(t.id)}" ${t.done?'checked':''} aria-label="完成 ${esc(p.title)} 第 ${i+1} 步"> 第 ${i+1} 步 · ${pretty(t.date)}</span><span>${t.minutes} 分鐘 ${t.done?'· 已完成':''}</span></label>`).join('')}</div>`:''}</article>`;}).join(''):`<div class="empty">目前還沒有讀書計畫。<button class="btn btn-dark" data-open-plan>＋ 建立第一個計畫</button></div>`;
  }
  function seedOf(s){let n=2166136261;for(const c of s){n^=c.charCodeAt(0);n=Math.imul(n,16777619)}return n>>>0;}
  function shuffled(items,seed){const a=[...items];let x=seed||1;for(let i=a.length-1;i>0;i--){x^=x<<13;x^=x>>>17;x^=x<<5;const j=(x>>>0)%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
  function startQuiz(force=false){const custom=data.questions.map(q=>({...q,custom:true}));const all=[...custom,...quizBank];const chosen=shuffled(all,seedOf(today())).slice(0,5);data.quiz={date:today(),items:chosen,index:0,score:0,answered:false,feedback:''};save(force);}
  const normalize=s=>s.trim().replace(/\s+/g,'').toLocaleLowerCase();
  function renderQuiz(){
    if(!data.quiz||data.quiz.date!==today())startQuiz();
    const quiz=data.quiz, area=$('#quiz-area');
    if(quiz.index>=5){area.innerHTML=`<div class="quiz-panel"><div class="section-kicker">NICE WORK TODAY</div><div class="quiz-result"><h2>今天的複習完成了！</h2><strong>${quiz.score} <span style="font-size:20px;color:#b1c3a9">/ 5</span></strong><p>不管答對幾題，願意複習就是很棒的一步。<br>明天再回來，繼續練習吧。</p><button class="btn btn-outline" data-restart-quiz>再練習一次</button></div></div>`;}
    else {const q=quiz.items[quiz.index]; if(!q||!validText(q.q,120)||!validText(q.answer,120)||(!q.custom&&!Array.isArray(q.options))){data.quiz=null;save();startQuiz();return renderQuiz();} area.innerHTML=`<div class="quiz-panel"><div class="quiz-progress"><span>TODAY'S QUIZ ${quiz.index+1} / 5</span><span>${q.custom?'你的題目':'範例題庫'}</span></div><h2>${esc(q.q)}</h2>${q.custom?`<form id="quiz-answer-form"><input class="quiz-input" name="answer" autocomplete="off" placeholder="輸入你的答案" ${quiz.answered?'disabled':''} required><button class="btn btn-dark quiz-next" ${quiz.answered?'disabled':''}>確認答案</button></form>`:`<div class="quiz-options">${q.options.map(o=>`<button class="quiz-option ${quiz.answered&&o===q.answer?'correct':''} ${quiz.answered&&o===quiz.selected&&o!==q.answer?'incorrect':''}" data-answer="${esc(o)}" ${quiz.answered?'disabled':''}>${esc(o)}</button>`).join('')}</div>`}${quiz.answered?`<div class="quiz-feedback ${quiz.correct?'':'wrong'}">${quiz.correct?'答對了，做得好！':'答案是：'+esc(q.answer)}</div><button class="btn btn-dark quiz-next" data-next-question>${quiz.index===4?'查看結果':'下一題'} ↗</button>`:''}</div>`;}
    $('#custom-questions').innerHTML=data.questions.length?`<div class="question-list">${data.questions.map(q=>`<div class="question-row"><div>${esc(q.q)}<small>答案：${esc(q.answer)}</small></div><button class="small-link danger" data-delete-question="${esc(q.id)}">刪除</button></div>`).join('')}</div>`:'<p style="margin-top:15px">還沒有自訂題目。新增後，會從下一次產生的每日測驗開始加入抽題。</p>';
  }
  function answer(value){const q=data.quiz.items[data.quiz.index];if(data.quiz.answered)return;data.quiz.answered=true;data.quiz.selected=value;data.quiz.correct=normalize(value)===normalize(q.answer);if(data.quiz.correct)data.quiz.score++;save();render();}
  function render(){renderHome();renderPlans();if(activeView==='quiz')renderQuiz();storageWarning();}
  function downloadBlob(content,name,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function exportData(){const payload={version:1,exportedAt:new Date().toISOString(),data:{plans:data.plans,questions:data.questions,quiz:data.quiz}};downloadBlob(JSON.stringify(payload,null,2),`xiao-bu-backup-${today()}.json`,'application/json');toast(storageFailed||storageNeedsRepair?'已匯出目前暫時資料。':'資料已匯出。');}
  function exportRawData(){if(rawStoredData===null)return;downloadBlob(rawStoredData,`xiao-bu-unreadable-data-${today()}.json`,'application/json');toast('已匯出原始資料，請妥善保存。');}
  async function readImport(file){if(!file||file.size>MAX_IMPORT_BYTES)throw new Error('檔案不可超過 1 MB');const parsed=JSON.parse(await file.text()),candidate=parsed?.data??parsed;pendingImport=validateData(candidate);$('#import-file-name').textContent=`檔案：${file.name}（將取代目前資料）`;$('#import-dialog').showModal();}
  document.addEventListener('click',e=>{
    const nav=e.target.closest('[data-view]'); if(nav){navigate(nav.dataset.view);return;}
    if(e.target.closest('[data-go-plans]')){navigate('plans');return;}
    if(e.target.closest('[data-go-quiz]')){navigate('quiz');return;}
    if(e.target.closest('[data-open-plan]')){const input=$('#plan-form [name=due]');input.min=today();if(!input.value||input.value<today())input.value=addDays(today(),7);$('#plan-dialog').showModal();return;}
    if(e.target.closest('#open-question')){$('#question-dialog').showModal();return;}
    if(e.target.id==='export-data'){exportData();return;}
    if(e.target.id==='export-raw-data'){exportRawData();return;}
    if(e.target.id==='import-data'){$('#import-file').click();return;}
    if(e.target.id==='confirm-import'){if(pendingImport){data=pendingImport;pendingImport=null;$('#import-dialog').close();const saved=save(true);render();toast(saved?'資料已匯入。':'資料已載入但無法儲存，請先匯出備份。');}return;}
    const close=e.target.closest('[data-close]');if(close){document.getElementById(close.dataset.close).close();return;}
    const del=e.target.closest('[data-delete-plan]');if(del){const p=data.plans.find(p=>p.id===del.dataset.deletePlan);if(p&&confirm(`確定刪除「${p.title}」及其小任務？`)){data.plans=data.plans.filter(x=>x.id!==p.id);save();render();toast('計畫已刪除');}return;}
    const toggle=e.target.closest('[data-toggle-plan]');if(toggle){openPlan=openPlan===toggle.dataset.togglePlan?null:toggle.dataset.togglePlan;render();return;}
    const answerButton=e.target.closest('[data-answer]');if(answerButton){answer(answerButton.dataset.answer);return;}
    if(e.target.closest('[data-next-question]')){data.quiz.index++;data.quiz.answered=false;data.quiz.selected='';save();render();return;}
    if(e.target.closest('[data-restart-quiz]')){startQuiz();render();return;}
    const dq=e.target.closest('[data-delete-question]');if(dq){data.questions=data.questions.filter(q=>q.id!==dq.dataset.deleteQuestion);save();render();toast('題目已刪除');}
  });
  document.addEventListener('change',e=>{if(e.target.id==='import-file'){const file=e.target.files[0];e.target.value='';readImport(file).catch(err=>{pendingImport=null;toast(`匯入失敗：${err.message}；目前資料未變更。`);});return;}if(e.target.matches('[data-task]')){for(const p of data.plans){const t=p.tasks.find(t=>t.id===e.target.dataset.task);if(t){t.done=e.target.checked;break;}}save();render();}});
  $('#plan-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target), title=String(f.get('title')).trim(),subject=String(f.get('subject')).trim(),due=String(f.get('due')),minutes=Number(f.get('minutes'));if(!title||!subject){toast('請填寫計畫名稱和科目');return;}if(due<today()||due>addDays(today(),180)){toast('請選擇今天起 180 天內的日期');return;}if(minutes<5||minutes>3000||!Number.isFinite(minutes)){toast('請輸入 5 至 3000 分鐘');return;}data.plans.push(makePlan(title,subject,due,minutes));save();e.target.reset();$('#plan-dialog').close();render();toast('計畫建立好了，一起慢慢來！');});
  $('#question-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),q=String(f.get('question')).trim(),answerText=String(f.get('answer')).trim();if(!q||!answerText){toast('請填寫問題和答案');return;}data.questions.push({id:id(),q,answer:answerText});save();e.target.reset();$('#question-dialog').close();render();toast('已加入題庫，下一次產生測驗時會抽題');});
  document.addEventListener('submit',e=>{if(e.target.id==='quiz-answer-form'){e.preventDefault();answer(new FormData(e.target).get('answer'));}});
  window.addEventListener('focus',checkDay);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDay();});setInterval(checkDay,60000);render();
})();
