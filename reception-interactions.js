(() => {
  const $ = s => document.querySelector(s);
  const seed = () => window.RECEPTION_CALLS.map(c => ({...structuredClone(c.answer), text:c.text, status:'pending', ...(c.call_id==='LZ260712-0043'?{status:'submitted',dispatchState:'awaiting',assignee:null}:{}), ...(c.call_id === 'LZ260712-0032' ? {urgency:'特急'} : {})}));
  let calls = seed(), selected = calls[0].ticket_id, tab = 'pending', query = '';
  const toast = $('#toast');
  toast.setAttribute('role','status');
  function notify(text) { toast.textContent=text; toast.style.display='block'; clearTimeout(window.toastTimer); window.toastTimer=setTimeout(()=>toast.style.display='none',3200); }
  const inputs = [...document.querySelectorAll('.detail input,.detail select,.detail textarea')];
  const keys=['request_type','category_codes','urgency','summary','injured','trapped','measures_taken','caller_ask','address_text','district','street'];
  const labels=['诉求类型','问题分类','紧急程度','诉求摘要','受伤人数','被困人数','已采取的措施','来电人诉求','事发地址','区县','街道'];
  const cats={'PS-02-02':'下穿通道和隧道积水','PS-02-01':'道路积水'};
  inputs.forEach((el,i)=> { el.id='field-'+keys[i]; el.setAttribute('aria-label',labels[i]); el.previousElementSibling.htmlFor=el.id; });
  inputs[1].replaceChildren(...Object.entries(cats).map(([v,t])=>new Option(t,v)));
  const needsManual=c=>['LZ260712-0029','LZ260712-0043'].includes(c.ticket_id);
  const dispatchLabel=c=>c.dispatchState==='awaiting'?'待派单员判定':'已派至'+(c.assignee||'市排水管理处');
  const current=()=>calls.find(c=>c.ticket_id===selected);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function persist(){try{localStorage.setItem('tianshu-reception-v1',JSON.stringify(calls));}catch{notify('当前浏览器无法保存进度，刷新后将恢复初始数据');}}
  try { const saved=JSON.parse(localStorage.getItem('tianshu-reception-v1')); if(Array.isArray(saved)&&saved.length===calls.length&&saved.every((c,i)=>c.ticket_id===calls[i].ticket_id&&['pending','submitted'].includes(c.status))) calls=saved; } catch {}
  // v2 preserves existing progress while introducing the pre-submitted demonstration ticket.
  try { if(!localStorage.getItem('tianshu-dispatch-seed-v2')){const fixed=calls.find(c=>c.ticket_id==='LZ260712-0043');if(fixed.status==='pending'){fixed.status='submitted';fixed.dispatchState='awaiting';fixed.assignee=null;}persist();localStorage.setItem('tianshu-dispatch-seed-v2','1');} } catch {}
  function clearErrors(){document.querySelectorAll('.error').forEach(e=>e.remove());inputs.forEach(e=>{e.classList.remove('invalid');e.removeAttribute('aria-invalid');});}
  function renderList(){
    const pending=calls.filter(c=>c.status==='pending').length;
    $('#pending').textContent=pending; $('#submitted').textContent=calls.length-pending;
    $('.nav span').textContent=pending;
    document.querySelectorAll('.tab').forEach((b,i)=>{b.classList.toggle('active',tab===(i?'submitted':'pending'));b.setAttribute('aria-selected',String(tab===(i?'submitted':'pending')));b.querySelector('em').textContent=i?calls.length-pending:pending;});
    const visible=calls.filter(c=>c.status===tab&&[c.summary,c.text,c.address_text,c.ticket_id,c.caller_phone].join(' ').includes(query));
    $('#calllist').innerHTML=visible.length?visible.map(c=>`<button class="call ${c.ticket_id===selected?'active':''}" data-id="${esc(c.ticket_id)}"><div class="calltop"><span class="time">${esc(c.call_time.slice(11,16))}</span><span class="tag ${c.status==='pending'?'warn':''}">${c.status==='submitted'?'已提交':'待核对'}</span>${c.urgency==='特急'?'<span class="tag" style="color:#b35b50;background:#fbebe8">特急</span>':''}<span class="calltype">${esc(cats[c.category_codes[0]]||'待分类')}</span></div><h3>${esc(c.summary)}</h3><p>${esc(c.address_text)} · ${esc(c.request_type)}</p></button>`).join(''):'<div class="empty">'+(query?'没有匹配的来电，请换个关键词':'当前没有'+(tab==='submitted'?'已提交':'待核对')+'工单')+'</div>';
    $('.listfoot').textContent=`当前显示 ${visible.length} 条，共 ${calls.length} 条来电`;
  }
  function renderDetail(){
    clearErrors();const c=current(),done=c?.status==='submitted';$('.detail').classList.toggle('emptydetail',!c);$('.detail').classList.toggle('readonly',!!done);
    if(!c){$('.eyebrow code').textContent='来电详情';$('.detail h2').textContent='请选择一条来电';$('.meta').textContent='切换列表或搜索后选择来电，查看对应工单。';$('#detailstatus').textContent='暂无选中';return;}
    $('.eyebrow code').textContent='来电 / '+c.ticket_id;$('.detail h2').textContent=c.summary||'待补充诉求摘要';
    $('.meta').innerHTML=`<span>来电时间　${esc(c.call_time.replace('T',' '))}</span><span>来电号码　${esc(c.caller_phone)}</span><span>渠道　${esc(c.channel)}</span>`;
    $('.transcript').textContent='“'+c.text+'”';$('#detailstatus').textContent=done?dispatchLabel(c):'待人工核对';
    inputs.forEach((el,i)=>{const k=keys[i];el.value=k==='category_codes'?c[k][0]:c[k]??'未提及';el.disabled=!!done;el.classList.toggle('mutedval',el.value==='未提及');});
    $('.maplabel').innerHTML=esc(c.address_text)+'<i>模拟定位</i>';
    $('.dispatch strong').textContent=done?dispatchLabel(c):needsManual(c)?'承办待判定 · 提交后转派单员':'建议派至　市排水管理处';
    $('.dispatch p').textContent='依据：'+(c.dispatchRule||(cats[c.category_codes[0]]||'未分类')+' · 演示权责规则');
    $('.dispatch .sla strong').textContent=c.dispatchDeadline||'24 小时';
    $('.footnote').textContent=done&&c.dispatchState==='awaiting'?'工单已提交 · 等待派单员选择承办单位':!done&&needsManual(c)?'泵站运行与排水处置职责需人工判定，提交后进入派单员待办':done?(c.urgency==='特急'?'已派出 · 已同步特急知晓标记':'已派出 · 本页提交完成'):c.urgency==='特急'?'提交后自动派出，同时标记为值班长待知晓':'核对无误后提交，工单将自动派出';
    $('#submit').disabled=!!done;$('#submit').textContent=done?(c.dispatchState==='awaiting'?'已提交 · 待人工判定':'已提交 · 已派出'):'确认并提交工单';
    const steps=document.querySelectorAll('.step');steps[2].classList.toggle('current',!done);steps[3].classList.toggle('current',!!done);steps[2].querySelector('.check').textContent=done?'✓':'3';steps[3].querySelector('.check').textContent=done?'✓':'4';
  }
  function render(){renderList();renderDetail();}
  $('#calllist').onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;selected=b.dataset.id;render();};
  document.querySelectorAll('.tab').forEach((b,i)=>b.onclick=()=>{tab=i?'submitted':'pending';selected=calls.find(c=>c.status===tab&&[c.summary,c.text,c.address_text,c.ticket_id,c.caller_phone].join(' ').includes(query))?.ticket_id;render();});
  $('.search input').oninput=e=>{query=e.target.value.trim();renderList();};
  inputs.forEach((el,i)=>el.addEventListener('input',()=>{const c=current();if(!c||c.status!=='pending')return;const key=keys[i];c[key]=key==='category_codes'?[el.value]:el.value;el.classList.remove('invalid');el.removeAttribute('aria-invalid');el.parentElement.querySelector('.error')?.remove();persist();if(key==='urgency'||key==='category_codes')render();}));
  $('#submit').onclick=()=>{
    const c=current();if(!c||c.status==='submitted')return;clearErrors();let first;
    inputs.forEach((el,i)=>{let error='';if([0,1,2,3,8].includes(i)&&!el.value.trim())error='请填写'+labels[i];if([4,5].includes(i)&&! /^(未提及|无|\d+\s*人?)$/.test(el.value.trim()))error='请输入非负整数、无或未提及';if(error){el.classList.add('invalid');el.setAttribute('aria-invalid','true');const msg=document.createElement('small');msg.className='error';msg.textContent=error;el.after(msg);first??=el;}});
    if(first){first.focus();notify('请先补全或修正标红字段');return;}
    c.status='submitted';c.dispatchState=needsManual(c)?'awaiting':'dispatched';c.assignee=needsManual(c)?null:'市排水管理处';c.acknowledgement=c.urgency==='特急'?'unread':null;persist();tab='submitted';render();notify(needsManual(c)?'工单已提交，已进入派单员人工判定待办':c.urgency==='特急'?'工单已派出，已记录特急待知晓状态':'工单提交成功，已派至市排水管理处');
  };
  $('#role').setAttribute('aria-expanded','false');
  $('#rolepop').innerHTML='<strong>切换演示身份</strong><button data-role="受理员">王敏 · 受理员　✓</button><button data-role="派单员">陈立 · 派单员</button><button data-role="值班长">赵刚 · 值班长</button><button data-role="主任">李主任 · 主任</button><hr style="border:0;border-top:1px solid #edf1ed"><small style="color:#8b9a90">切换角色，体验同一事件的协同流转</small>';
  const closeRole=()=>{$('#rolepop').style.display='none';$('#role').setAttribute('aria-expanded','false');};
  $('#role').onclick=()=>{const open=$('#rolepop').style.display!=='block';$('#rolepop').style.display=open?'block':'none';$('#role').setAttribute('aria-expanded',String(open));};
  $('#rolepop').onclick=e=>{const b=e.target.closest('[data-role]');if(!b)return;closeRole();if(['受理员','派单员','值班长','主任'].includes(b.dataset.role)){window.dispatchWorkbench.switchRole(b.dataset.role);}else notify(b.dataset.role+'工作台将在后续制作，本次暂不切换');};
  document.addEventListener('click',e=>{if(!e.target.closest('#role')&&!e.target.closest('#rolepop'))closeRole();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeRole();});
  const reset=document.createElement('button');reset.className='reset';reset.textContent='重新演示';$('.metrics').prepend(reset);
  reset.onclick=()=>{if(!confirm('将清除本页的编辑和提交进度，恢复 20 条初始来电。是否重新演示？'))return;window.directorWorkbench.reset();window.dutyWorkbench.reset();calls=seed();selected=calls[0].ticket_id;tab='pending';query='';$('.search input').value='';persist();render();notify('已恢复初始演示状态');};
  window.receptionBridge={getCalls:()=>calls,persist,render,notify,escape:esc,showCall:(id)=>{query='';$('.search input').value='';selected=id;tab=calls.find(c=>c.ticket_id===id)?.status||'pending';render();},reset:()=>reset.click()};
  render();
  window.dispatchWorkbench.init(window.receptionBridge);
  window.dutyWorkbench.init(window.receptionBridge);
  window.directorWorkbench.init(window.receptionBridge);
})();
