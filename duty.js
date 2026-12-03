window.dutyWorkbench=(()=>{
  const $=s=>document.querySelector(s);
  let api,section='urgent',record,events=[],dialogTicket;
  const storage='tianshu-duty-v1';
  try{const saved=JSON.parse(localStorage.getItem(storage));if(saved&&['pending','confirmed','returned'].includes(saved.status))record=saved;}catch{}
  const urgent=()=>api.getCalls().filter(c=>c.status==='submitted'&&c.urgency==='特急');
  function save(){try{if(record)localStorage.setItem(storage,JSON.stringify(record));else localStorage.removeItem(storage);}catch{api.notify('浏览器无法保存调拨状态');}}
  function reset(){record=null;events=[];section='urgent';save();}
  function updateBadge(){if(!$('#duty-page').hidden)$('.nav span').textContent=urgent().filter(c=>c.acknowledgement!=='read').length;}
  function show(next='urgent'){section=next;$('#duty-page').hidden=false;render();}
  function render(){
    updateBadge();const esc=api.escape,rows=urgent(),unread=rows.filter(c=>c.acknowledgement!=='read').length;
    $('.crumb b').textContent=section==='urgent'?'特急待办':'值班问答';
    $('#duty-question-nav').classList.toggle('active',section==='chat');
    $('#duty-page').innerHTML=`<div class="duty-mobile-tabs"><button class="dispatch-outline" data-duty-section="urgent">特急待办</button><button class="dispatch-outline" data-duty-section="chat">值班问答</button></div><div class="dispatch-heading"><div><h1>${section==='urgent'?'待办 · 特急工单':'值班问答'}</h1><p class="sub">${section==='urgent'?'特急工单同步知晓，派单照常进行。':'点击下方预设问题，查看现场情况或发起物资调拨。'}</p></div><div class="dispatch-count"><strong>${unread}</strong><span>未读特急</span><button class="reset" id="duty-reset">重新演示</button></div></div>`;
    if(section==='urgent'){
      $('#duty-page').innerHTML+=`<div class="dispatch-note">“已阅”只记录值班长知晓情况，不改变派单状态，也不代表审批或办结。</div><div class="dispatch-table">${rows.length?rows.map(c=>`<div class="duty-urgent"><div class="info"><h3>${esc(c.summary)}</h3><p>${esc(c.ticket_id)}　·　${esc(c.address_text)}　·　${esc(c.call_time.slice(11,16))}</p></div><span class="tag">${c.dispatchState==='awaiting'?'待派单员判定':'已派至 '+esc(c.assignee||'市排水管理处')}</span><button class="dispatch-outline" data-urgent-detail="${esc(c.ticket_id)}">查看</button><button class="dispatch-outline" data-read="${esc(c.ticket_id)}" ${c.acknowledgement==='read'?'disabled':''}>${c.acknowledgement==='read'?'已阅':'标记已阅'}</button></div>`).join(''):'<div class="dispatch-empty"><strong>暂无特急工单</strong>受理员提交特急工单后，会同步出现在这里。</div>'}</div><div class="dispatch-guide"><div><strong>体验特急同步</strong><p>站前隧道南口案例 LZ260712-0032 已在演示副本中设为特急。</p></div><button class="dispatch-outline" id="duty-go-reception">${rows.some(c=>c.ticket_id==='LZ260712-0032')?'查看对应受理记录':'去受理台提交特急案例'}</button></div>`;
    }else{
      $('#duty-page').innerHTML+='<div class="duty-layout"><section class="duty-chat"><div class="chat-head"><b>天枢 · 值班助手</b>工单查询 / 队伍资料 / 物资调拨</div><div class="chat-log" id="chat-log" aria-live="polite"></div><div class="chat-prompts"><button data-question="scene">隧道里困了几个人？</button><button data-question="team">15 分钟内谁能赶到？</button><button data-question="supply">站前隧道泵站要 200 袋沙袋</button></div><div class="chat-input"><input readonly aria-label="预设问题输入框" placeholder="请点击上方预设问题，无需输入"></div></section><section class="supply-site"><div class="supply-bar">● ● ●　 本地模拟窗口 · 应急物资网站</div><div class="supply-title">城市应急物资管理平台</div><div class="supply-tabs"><span>库存查询</span><span class="active">调拨申请</span></div><div class="supply-body" id="supply-body"></div></section></div>';
      renderChat();
    }
  }
  function renderChat(){
    const esc=api.escape;
    $('#chat-log').innerHTML=events.length?events.map(e=>`<div class="chat-question">${esc(e.q)}</div><div class="chat-answer">${esc(e.a)}<small>${esc(e.source)}</small></div>`).join(''):'<div class="chat-welcome"><strong>现场信息，随问随查。</strong>选择一个预设问题，体验工单查询、队伍推荐与物资调拨。<br>来电未说明的信息保持“未提及”。</div>';
    if(record){$('#chat-log').innerHTML+=`<div class="transfer-card"><h3>调拨单 · ${record.status==='pending'?'等您确认':record.status==='confirmed'?'已确认提交':'已退回'}</h3><dl><dt>调出仓库</dt><dd>2 号仓库</dd><dt>品名</dt><dd>沙袋</dd><dt>数量</dt><dd>200 袋</dd><dt>送达地点</dt><dd>站前隧道泵站</dd><dt>申请单位</dt><dd>12345 值班室</dd><dt>联系人</dt><dd>赵刚</dd></dl>${record.status==='pending'?'<p class="warning">请核对调拨信息。确认后才会在右侧模拟网站提交。</p><footer><button class="dispatch-outline" id="return-supply">退回</button><button class="primary" id="confirm-supply">确认提交</button></footer>':`<div class="transfer-status">${record.status==='confirmed'?'✓ 已提交 · 调拨单 DB-DEMO-0001 · 待仓库办理':'已退回 · 未提交，模拟库存未变化'}</div>`}</div>`;}
    const active=!!record,confirmed=record?.status==='confirmed';
    $('#supply-body').innerHTML=`<div class="inventory"><span>2 号仓库 · 沙袋库存</span><strong>${confirmed?'800':'1,000'} 袋（模拟）</strong></div>`+[['调出仓库','2 号仓库'],['品名','沙袋'],['数量','200'],['送达地点','站前隧道泵站'],['申请单位','12345 值班室'],['联系人','赵刚']].map(([label,value])=>`<label class="supply-field"><span>${label}</span><input aria-label="模拟网站${label}" readonly value="${active?esc(value):''}" placeholder="等待助手填入"></label>`).join('')+`<button class="dispatch-outline" disabled>${confirmed?'已提交':'提交 · 等待值班长确认'}</button><div class="site-status ${confirmed?'success':''}">${!record?'尚未填写调拨申请。':record.status==='pending'?'表单已填好，停在提交前，等待左侧人工确认。':confirmed?'提交成功 · DB-DEMO-0001；模拟可用库存已扣减 200 袋。':'申请已退回，本次未提交；可重新点击沙袋需求生成申请。'}</div><p class="supply-note">本地模拟界面 · 库存、仓库与队伍均为辅助演示资料，不连接真实系统。</p>`;
    $('#confirm-supply')?.addEventListener('click',()=>finishSupply('confirmed'));
    $('#return-supply')?.addEventListener('click',()=>finishSupply('returned'));
    $('#chat-log').scrollTop=$('#chat-log').scrollHeight;
  }
  function finishSupply(status){if(record?.status!=='pending')return;record.status=status;save();renderChat();api.notify(status==='confirmed'?'模拟调拨已提交，库存扣减 200 袋':'调拨已退回，未提交、未扣减库存');}
  function ask(key){
    const submitted=api.getCalls().filter(c=>c.status==='submitted'&&c.category_codes.includes('PS-02-02'));
    if(key==='scene')events.push({q:'隧道里困了几个人？',a:`当前已提交的隧道积水相关工单共 ${submitted.length} 条。\n${submitted.length?'相关来电未能确认仍被困人数，不能据此汇总为 0 人。':'目前暂无已提交的相关工单，无法判断现场人数。'}\n被困人数：未提及。建议现场核实。`,source:'依据：已提交来电工单；不会推断未提及的人数。'});
    if(key==='team')events.push({q:'15 分钟内谁能赶到？',a:'按辅助模拟资料，排水抢险一队预计 12 分钟到达站前隧道泵站；市政设备维护队预计 18 分钟。\n15 分钟内推荐：排水抢险一队。\n参考路线：站前路 → 建设街 → 泵站北侧入口。',source:'依据：预设队伍位置与路线，仅为模拟预计时间；本操作未下达出动指令。'});
    if(key==='supply'){
      if(record?.status==='confirmed'){api.notify('此调拨单已提交，请勿重复提交');return;}
      if(record?.status==='pending'){api.notify('已有调拨单等待确认，请先确认或退回');return;}
      record={status:'pending'};save();events.push({q:'站前隧道泵站要 200 袋沙袋',a:'已查询模拟库存：2 号仓库有沙袋 1,000 袋，满足需求。\n已在右侧填好调拨申请，尚未提交。请核对下方调拨单。',source:'依据：本地模拟物资资料；必须经值班长确认后提交。'});
    }
    renderChat();
  }
  function init(bridge){
    api=bridge;const page=document.createElement('section');page.id='duty-page';page.className='duty-view';page.hidden=true;$('.main').append(page);
    const nav=document.createElement('div');nav.id='duty-nav';nav.className='duty-nav';nav.hidden=true;nav.innerHTML='<button id="duty-question-nav">值班问答</button>';$('.nav').after(nav);$('#duty-question-nav').onclick=()=>show('chat');
    const d=document.createElement('dialog');d.className='duty-detail';d.id='duty-detail';d.setAttribute('aria-labelledby','duty-detail-title');document.body.append(d);
    page.onclick=e=>{const b=e.target.closest('button');if(!b)return;
      if(b.dataset.dutySection)show(b.dataset.dutySection);
      if(b.id==='duty-reset'){api.reset();render();}
      if(b.id==='duty-go-reception'){window.dispatchWorkbench.switchRole('受理员');api.showCall('LZ260712-0032');}
      if(b.dataset.read){const c=urgent().find(c=>c.ticket_id===b.dataset.read);if(c&&c.acknowledgement!=='read'){c.acknowledgement='read';api.persist();render();api.notify('已记录值班长知晓，派单状态保持不变');}}
      if(b.dataset.urgentDetail){const c=urgent().find(c=>c.ticket_id===b.dataset.urgentDetail);dialogTicket=c;const esc=api.escape;d.innerHTML=`<h2 id="duty-detail-title">特急工单 ${esc(c.ticket_id)}</h2><dl><dt>诉求</dt><dd>${esc(c.summary)}</dd><dt>来电原文</dt><dd>${esc(c.text)}</dd><dt>事发地点</dt><dd>${esc(c.address_text)}</dd><dt>被困人数</dt><dd>${esc(c.trapped??'未提及')}</dd><dt>派单状态</dt><dd>${c.dispatchState==='awaiting'?'待派单员判定':'已派至 '+esc(c.assignee||'市排水管理处')}</dd></dl><div class="buttons"><button class="dispatch-outline" id="close-urgent">关闭</button><button class="primary" id="detail-read" ${c.acknowledgement==='read'?'disabled':''}>${c.acknowledgement==='read'?'已阅':'标记已阅'}</button></div>`;d.showModal();}
      if(b.dataset.question)ask(b.dataset.question);
      if(['confirm-supply','return-supply'].includes(b.id)&&record?.status==='pending'){record.status=b.id==='confirm-supply'?'confirmed':'returned';save();renderChat();api.notify(record.status==='confirmed'?'模拟调拨已提交，库存扣减 200 袋':'调拨已退回，未提交、未扣减库存');}
    };
    d.onclick=e=>{if(e.target.id==='close-urgent')d.close();if(e.target.id==='detail-read'&&dialogTicket){dialogTicket.acknowledgement='read';api.persist();d.close();render();api.notify('已记录值班长知晓');}};
  }
  return {init,show,reset,updateBadge};
})();
