'use strict';
function readSharedSettings(){try{return JSON.parse(localStorage.getItem('examtrainer.settings')||'{}')||{}}catch(e){return {}}}
function localized(value){return typeof value==='string'?{en:value}:value}
function normalizeBank(input,entry){
 if(!input||typeof input!=='object')throw Error('JSON phải là một đối tượng / Expected a JSON object.');
 let bank=input;
 // Also accept the original flat bank format used by the linked question source.
 if(!input.meta&&Array.isArray(input.questions)){
  const titles=[...new Set([...(input.topics||[]).map(t=>typeof t==='string'?t:t.title?.en),...input.questions.map(q=>q.topic)].filter(Boolean))];
  bank={meta:{code:input.code,title:localized(input.title||entry.title||input.code),org:input.vendor||'',pass:input.target==null?70:Number(input.target)*100},topics:titles.map((title,index)=>({n:index+1,title:{en:title},questions:input.questions.filter(q=>q.topic===title).map((q,qi)=>{
   const item={...q,id:String(q.id),n:q.n??q.id??qi+1,topic:index+1,stem:localized(q.stem||q.q),explain:typeof q.explain==='string'?{text:q.explain}:q.explain||{}};
   if(q.type==='match'){
    if(!Array.isArray(q.choices)||!Array.isArray(q.items))throw Error('Câu match thiếu choices/items.');
    const yesNo=q.choices.length===2&&q.choices[0].toLowerCase()==='yes'&&q.choices[1].toLowerCase()==='no';
    if(yesNo){item.type='yesno';item.rows=q.items.map(r=>({t:localized(r.text),a:r.answer===0?'Y':r.answer===1?'N':null}))}
    else{item.type='dropdown';item.blanks=q.items.map(r=>({label:localized(r.text),opts:q.choices.map(localized),a:r.answer}))}
   }else if(!q.type||q.type==='mcq'){
    item.type='mcq';item.options=(q.options||[]).map(o=>({k:String(o.k??o.id),t:localized(o.t??o.text),...(o.code?{code:o.code}:{})}));item.answer=Array.isArray(q.answer)?q.answer.map(String):[String(q.answer)];item.multi=item.answer.length>1;
   }
   return item;
  })}))};
 }
 if(!bank.meta||typeof bank.meta.code!=='string'||bank.meta.code!==entry.code)throw Error('Mã cert trong JSON không khớp danh sách / Certificate code mismatch.');
 if(!Array.isArray(bank.topics)||!bank.topics.length)throw Error('Bộ đề chưa có chủ đề / No topics in this bank.');
 bank.meta.title=localized(bank.meta.title||entry.title||entry.code);
 if(!bank.meta.title||typeof bank.meta.title.en!=='string')throw Error('Thiếu tên chứng chỉ / Missing certificate title.');
 bank.meta.pass=Number(bank.meta.pass??70);if(!Number.isFinite(bank.meta.pass)||bank.meta.pass<0||bank.meta.pass>100)throw Error('Ngưỡng đạt phải từ 0 đến 100 / Invalid pass mark.');
 const ids=new Set(),topics=new Set();let total=0;
 const textOK=o=>o&&typeof o.en==='string';
 for(const topic of bank.topics){
  if(!Number.isInteger(topic.n)||topics.has(topic.n)||!Array.isArray(topic.questions))throw Error('Chủ đề không hợp lệ hoặc trùng số / Invalid or duplicate topic.');topics.add(topic.n);topic.title=localized(topic.title);if(!textOK(topic.title))throw Error('Thiếu tên chủ đề / Missing topic title.');
  for(const q of topic.questions){
   if(q.id===undefined||q.id===null)throw Error('Câu hỏi thiếu ID / Missing question ID.');q.id=String(q.id);
   if(!/^[A-Za-z0-9_-]+$/.test(q.id)||['__proto__','constructor','prototype'].includes(q.id)||ids.has(q.id))throw Error('ID câu hỏi không hợp lệ hoặc trùng / Invalid or duplicate question ID.');ids.add(q.id);q.topic=topic.n;q.n=q.n??total+1;total++;
   q.stem=localized(q.stem);if(!textOK(q.stem))throw Error('Câu hỏi thiếu nội dung / Missing question stem.');
   q.explain=typeof q.explain==='string'?{text:q.explain}:q.explain||{};
   if(q.type==='mcq'){
    if(!Array.isArray(q.options)||!q.options.length||!Array.isArray(q.answer)||!q.answer.length)throw Error('Câu mcq thiếu phương án hoặc đáp án / Invalid MCQ.');
    const keys=new Set();for(const o of q.options){o.k=String(o.k);o.t=localized(o.t);if(!/^[A-Z]$/.test(o.k)||keys.has(o.k)||!textOK(o.t))throw Error('Phương án mcq không hợp lệ / Invalid MCQ option.');keys.add(o.k)}
    q.answer=q.answer.map(String);if(new Set(q.answer).size!==q.answer.length||q.answer.some(a=>!keys.has(a)))throw Error('Đáp án mcq không khớp phương án / Invalid MCQ answer.');q.multi=q.answer.length>1;
   }else if(q.type==='yesno'){
    if(!Array.isArray(q.rows)||!q.rows.length)throw Error('Câu yesno thiếu dòng / Invalid yes/no question.');for(const r of q.rows){r.t=localized(r.t);if(!textOK(r.t)||!['Y','N'].includes(r.a))throw Error('Dòng yesno không hợp lệ / Invalid yes/no row.')}
   }else if(q.type==='dropdown'){
    if(!Array.isArray(q.blanks)||!q.blanks.length)throw Error('Câu dropdown thiếu ô chọn / Invalid dropdown question.');for(const b of q.blanks){b.label=localized(b.label);if(!textOK(b.label)||!Array.isArray(b.opts)||!b.opts.length)throw Error('Ô dropdown không hợp lệ / Invalid dropdown blank.');b.opts=b.opts.map(localized);if(!b.opts.every(textOK)||!Number.isInteger(b.a)||b.a<0||b.a>=b.opts.length)throw Error('Đáp án dropdown không hợp lệ / Invalid dropdown answer.')}
   }else throw Error('Dạng câu chưa được hỗ trợ / Unsupported question type: '+q.type);
  }
 }
 if(!total)throw Error('Bộ đề chưa có câu hỏi / No questions in this bank.');
 return bank;
}
async function loadJSON(url){const response=await fetch(url,{cache:'no-cache'});if(!response.ok)throw Error('Không tải được / Cannot load '+new URL(url,location.href).pathname+' (HTTP '+response.status+')');return response.json()}
function preparePublishedProgress(bank,raw,revision){
 const fail=()=>{throw Error('Bản tiến độ chung không hợp lệ / Invalid published progress snapshot.')};
 if(!raw||raw.v!==2||raw.code!==bank.meta.code||typeof revision!=='string'||!revision||!raw.p||typeof raw.p!=='object'||Array.isArray(raw.p)||!Array.isArray(raw.history)||!Number.isFinite(Date.parse(raw.exportedAt)))fail();
 const questions=Object.fromEntries(bank.topics.flatMap(t=>t.questions).map(q=>[q.id,q]));
 for(const [id,p] of Object.entries(raw.p)){
  const q=questions[id];if(!q||!p||!Array.isArray(p.a)||![0,1].includes(p.done)||![true,false,null].includes(p.ok)||![0,1].includes(p.flag)||!Number.isInteger(p.n)||p.n<0||typeof p.note!=='string')fail();
  if(q.type==='mcq'){if(p.a.length>q.answer.length||new Set(p.a).size!==p.a.length||p.a.some(k=>!q.options.some(o=>o.k===k)))fail()}
  else if(q.type==='yesno'){if(p.a.length!==q.rows.length||p.a.some(v=>v!==null&&v!=='Y'&&v!=='N'))fail()}
  else if(p.a.length!==q.blanks.length||p.a.some((v,i)=>v!==null&&(!Number.isInteger(v)||v<0||v>=q.blanks[i].opts.length)))fail();
  if(p.ok!==null&&!p.done)fail();
 }
 for(const h of raw.history)if(!h||!Number.isFinite(h.pct)||h.pct<0||h.pct>100||!Number.isInteger(h.c)||!Number.isInteger(h.t)||h.c<0||h.t<1||h.c>h.t||!Number.isFinite(h.secs)||h.secs<0||!Number.isFinite(Date.parse(h.at)))fail();
 return {revision,exportedAt:raw.exportedAt,data:JSON.parse(JSON.stringify({p:raw.p,history:raw.history}))};
}

async function boot(){
 const status=document.getElementById('loadStatus'),tabs=document.getElementById('certTabs');
 const resize=()=>document.documentElement.style.setProperty('--top',Math.ceil(document.getElementById('mast').getBoundingClientRect().height)+'px');
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(document.getElementById('mast'));else window.addEventListener('resize',resize);resize();
 try{
  const manifestURL=new URL('data/certs.json',location.href),manifest=await loadJSON(manifestURL),certs=manifest.certs;
  if(!Array.isArray(certs)||!certs.length)throw Error('Danh sách chứng chỉ đang trống / No certifications configured.');
  const ids=new Set(),codes=new Set();for(const c of certs){if(!c||typeof c.id!=='string'||!/^[a-z0-9][a-z0-9-]*$/.test(c.id)||!c.code||typeof c.code!=='string'||!c.file||typeof c.file!=='string'||ids.has(c.id)||codes.has(c.code))throw Error('Danh sách chứng chỉ không hợp lệ / Invalid certificate manifest.');ids.add(c.id);codes.add(c.code)}
  const requested=new URL(location.href).searchParams.get('cert');let last;try{last=localStorage.getItem('examtrainer.activeCert')}catch(e){}
  const selected=certs.find(c=>c.id===requested)||certs.find(c=>c.id===last)||certs[0];
  const currentURL=new URL(location.href);currentURL.searchParams.set('cert',selected.id);history.replaceState(null,'',currentURL);
  tabs.replaceChildren(...certs.map(c=>{const a=document.createElement('a'),url=new URL(location.href);url.searchParams.set('cert',c.id);url.hash='';a.href=url.href;a.className='cert-tab';a.textContent=c.code;a.title=typeof c.title==='string'?c.title:c.title?.en||c.code;if(c.id===selected.id)a.setAttribute('aria-current','page');return a}));resize();
  const bankURL=new URL(selected.file,manifestURL);if(!['https:','http:','file:'].includes(bankURL.protocol))throw Error('Đường dẫn dữ liệu không hợp lệ / Invalid data URL.');
  const data=normalizeBank(await loadJSON(bankURL),selected);
  let publishedProgress=null;
  if(selected.progress){
   if(typeof selected.progress.file!=='string'||typeof selected.progress.revision!=='string')throw Error('Cấu hình bản tiến độ chung không hợp lệ / Invalid published progress configuration.');
   publishedProgress=preparePublishedProgress(data,await loadJSON(new URL(selected.progress.file,manifestURL)),selected.progress.revision);
  }
  startTrainer(data,publishedProgress);
  try{localStorage.setItem('examtrainer.activeCert',selected.id)}catch(e){}
  document.querySelector('.app').hidden=false;status.hidden=true;document.querySelectorAll('[data-mode]').forEach(b=>b.disabled=false);document.body.dataset.ready='true';resize();
 }catch(error){
  console.error('Exam Trainer:',error);status.replaceChildren();const h=document.createElement('h2'),p=document.createElement('p'),button=document.createElement('button');h.textContent='Không tải được bộ đề / Could not load question bank';p.textContent=error.message;button.textContent='Thử lại / Retry';button.className='btn';button.addEventListener('click',()=>location.reload());status.append(h,p,button);document.body.dataset.ready='error';
 }
}
boot();
