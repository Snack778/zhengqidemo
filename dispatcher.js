window.dispatchWorkbench=(()=>{
  let api, role='受理员', activeTab='awaiting', filter='', ticket, choice, ruleFilter='', previousFocus;
  const $=s=>document.querySelector(s);
  const rules=[
    {id:'DEMO-PS-01',name:'隧道积水及排水处置',unit:'市排水管理处',time:'24 小时',basis:'负责下穿通道积水排除、排水作业协调。'},
    {id:'DEMO-SZ-02',name:'排水泵站设备运行维护',unit:'市政设施养护中心',time:'24 小时',basis:'负责泵站设备故障排查及设施维护。'},
    {id:'DEMO-JT-03',name:'积水路段交通管制',unit:'市公安交管部门',time:'2 小时',basis:'负责积水路段封控及交通疏导。'}
  ];
  const manual=c=>c.status==='submitted'&&c.dispatchState==='awaiting';
  const handled=c=>c.status==='submitted'&&c.dispatchMethod==='manual';
  function render(){
    if(!api)return;const esc=api.escape,all=api.getCalls(),pending=all.filter(manual),done=all.filter(handled);
    $('#dispatch-count').textContent=pending.length;
    const guided=all.find(c=>c.ticket_id==='LZ260712-0029');
    $('#dispatch-guide').innerHTML=guided.status==='pending'?'<div><strong>体验跨角色流转</strong><p>另有一条泵站案例留在受理台。核对提交后，这里的待判定工单将增加一条。</p></div><button class="dispatch-outline" id="go-reception">去受理台提交另一条工单</button>':'<div><strong>跨角色流转已触发</strong><p>LZ260712-0029 已从受理台提交，'+(manual(guided)?'可在待判定列表中继续派单。':'可在已派出列表中查看结果。')+'</p></div><button class="dispatch-outline" id="go-reception">查看受理台对应工单</button>'; 
    if(role==='派单员')$('.nav span').textContent=pending.length;
    document.querySelectorAll('[data-dispatch-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.dispatchTab===activeTab);b.textContent=(b.dataset.dispatchTab==='awaiting'?'待判定 ':'已派出 ')+(b.dataset.dispatchTab==='awaiting'?pending.length:done.length);});
    const rows=(activeTab==='awaiting'?pending:done).filter(c=>[c.ticket_id,c.summary,c.address_text,c.assignee].join(' ').includes(filter));
    $('#dispatch-rows').innerHTML=rows.length?rows.map(c=>`<div class="dispatch-row dispatch-grid"><div><strong>${esc(c.ticket_id)}</strong><small>${esc(c.call_time.slice(5).replace('T',' '))}</small></div><div><p>${esc(c.summary)}</p><small>${esc(c.address_text)}</small></div><div>${esc(c.assignee||'承办职责需人工判定')}</div><div><span class="tag ${manual(c)?'warn':''}">${manual(c)?'待判定':'已派出'}</span></div><button class="dispatch-outline" data-open-ticket="${esc(c.ticket_id)}">${manual(c)?'判定派单':'查看结果'}</button></div>`).join(''):`<div class="dispatch-empty"><strong>${filter?'没有匹配的工单':activeTab==='awaiting'?'暂无待判定工单':'暂无人工派单记录'}</strong>${filter?'请更换工单编号、诉求或地址关键词。':activeTab==='awaiting'?'受理员提交需人工判定的工单后，会同步出现在这里。':'完成判定派单后，可在这里查看承办单位与判定依据。'}${!filter&&activeTab==='awaiting'?'<br><button class="dispatch-outline" id="go-reception">前往受理台 · 体验泵站案例</button><p style="font-size:10px;margin-top:12px">现有案例：LZ260712-0029 · 站前地道泵站疑似停转</p>':''}</div>`;
  }
  function switchRole(next){
    window.directorWorkbench.leave();role=next;$('#director-page').hidden=next!=='主任';$('#duty-page').hidden=next!=='值班长';$('#duty-nav').hidden=next!=='值班长';$('.content').hidden=next!=='受理员';$('#dispatch-page').hidden=next!=='派单员';
    $('.crumb b').textContent=next==='受理员'?'受理台':'待办';
    $('#role').innerHTML=next==='受理员'?'<span class="avatar">敏</span><span><strong>王敏</strong><small>受理员 · A0317</small></span><span style="color:#829088;margin-left:10px">⌄</span>':'<span class="avatar">立</span><span><strong>陈立</strong><small>派单员 · B0105</small></span><span style="color:#829088;margin-left:10px">⌄</span>';
    $('.nav').innerHTML='<svg><use href="#inbox"/></svg>'+(next==='受理员'?'受理台':'待办')+'<span>0</span>';
    document.querySelectorAll('#rolepop [data-role]').forEach(b=>b.textContent=({受理员:'王敏',派单员:'陈立',值班长:'赵刚',主任:'李主任'}[b.dataset.role])+' · '+b.dataset.role+(b.dataset.role===next?'　✓':''));
    if(next==='主任'){window.directorWorkbench.show();$('#role').innerHTML='<span class="avatar">任</span><span><strong>李主任</strong><small>主任 · L0001</small></span><span style="color:#829088;margin-left:10px">⌄</span>';$('.nav').innerHTML='<svg><use href="#pin"/></svg>全局态势<span>20</span>';}else if(next==='受理员')api.render();else if(next==='值班长'){window.dutyWorkbench.show();$('#role').innerHTML='<span class="avatar">刚</span><span><strong>赵刚</strong><small>值班长 · C0201</small></span><span style="color:#829088;margin-left:10px">⌄</span>';$('.nav').innerHTML='<svg><use href="#inbox"/></svg>特急待办<span>0</span>';window.dutyWorkbench.updateBadge();}else render();
  }
  function candidates(){
    const esc=api.escape;let list=ruleFilter?rules.filter(r=>[r.id,r.name,r.unit,r.basis].join(' ').includes(ruleFilter)):rules.slice(0,2);
    $('#candidate-list').innerHTML=list.length?list.map(r=>`<label class="candidate"><input type="radio" name="dispatch-rule" value="${r.id}" ${choice===r.id?'checked':''}><span><strong>${esc(r.id)}　${esc(r.name)}</strong><p>承办 ${esc(r.unit)}　·　办理期限 ${esc(r.time)}</p><small>${esc(r.basis)}<br>适用范围：本地演示 · 模拟权责条目</small></span></label>`).join(''):'<div class="empty">未找到匹配条目，请更换关键词。</div>';
    $('#confirm-dispatch').disabled=!choice;
    const r=rules.find(r=>r.id===choice);$('#selected-rule').textContent=r?'已选：'+r.unit:'请先选择一条承办依据';
  }
  function open(id){
    ticket=api.getCalls().find(c=>c.ticket_id===id);if(!ticket)return;choice=null;ruleFilter='';previousFocus=document.activeElement;
    const c=ticket,esc=api.escape,done=handled(c);$('#drawer-title').textContent=(done?'派单结果 ':'判定派单 ')+c.ticket_id;
    $('#drawer-content').innerHTML=`<dl class="drawer-facts"><dt>诉求</dt><dd>${esc(c.summary)}</dd><dt>事发地址</dt><dd>${esc(c.address_text)}</dd><dt>区县街道</dt><dd>${esc(c.district||'未提及')} / ${esc(c.street||'未提及')}</dd><dt>问题分类</dt><dd>${esc(c.category_codes[0]==='PS-02-01'?'道路积水':'下穿通道和隧道积水')}</dd><dt>紧急程度</dt><dd>${esc(c.urgency)}</dd></dl>`+(done?`<div class="drawer-result"><strong>✓ 工单已派出</strong><br>承办单位：${esc(c.assignee)}<br>办理期限：${esc(c.dispatchDeadline)}<br>判定依据：${esc(c.dispatchRule)}<br>操作人：陈立 · 派单员<br>派单方式：人工判定</div><p class="dispatch-endnote">结果已同步受理台，并保存在当前浏览器。</p>`:`<div class="judgment-reason"><strong>判定说明 · 演示规则</strong><br>来电同时涉及隧道积水与泵站疑似停转。系统无法在排水处置与设备维护之间直接确定承办职责，请依据以下模拟权责条目人工选择。</div><h3>系统给出的候选</h3><div class="drawer-search"><input aria-label="搜索承办条目" placeholder="搜索事项、承办单位或条目编号"></div><div id="candidate-list"></div><p class="dispatch-endnote">以上均为本地模拟条目，不代表真实部门职责。</p>`);
    $('#drawer-actions').innerHTML=done?'<small>已完成派单，不可重复操作</small><div class="buttons"><button class="dispatch-outline" data-close-drawer>关闭</button></div>':'<small id="selected-rule">请先选择一条承办依据</small><div class="buttons"><button class="dispatch-outline" data-close-drawer>取消</button><button class="primary" id="confirm-dispatch" disabled>确认派出</button></div>';
    if(!done)candidates();$('#dispatch-drawer').showModal();
  }
  function close(){ $('#dispatch-drawer').close();previousFocus?.isConnected&&previousFocus.focus(); }
  function init(bridge){
    api=bridge;const page=document.createElement('section');page.id='dispatch-page';page.className='dispatch-page';page.hidden=true;
    page.innerHTML='<div class="dispatch-heading"><div><h1>待办 · 人工判定</h1><p class="sub">明确承办职责，让每一张工单准确流转。</p></div><div class="dispatch-count"><strong id="dispatch-count">0</strong><span>待判定</span><button class="reset" id="dispatch-reset">重新演示</button></div></div><div class="dispatch-note">这里只处理承办职责不明确的工单；判定明确的工单提交后自动派出。</div><div class="dispatch-guide" id="dispatch-guide"></div><div class="dispatch-table"><div class="dispatch-toolbar"><div class="dispatch-tabs"><button data-dispatch-tab="awaiting">待判定</button><button data-dispatch-tab="dispatched">已派出</button></div><input class="dispatch-filter" aria-label="搜索派单工单" placeholder="搜索工单编号、诉求或地址"></div><div class="dispatch-labels dispatch-grid"><span>工单</span><span>诉求 / 事发地址</span><span>承办单位</span><span>状态</span><span>操作</span></div><div id="dispatch-rows"></div></div><div class="dispatch-endnote">本地演示数据 · 与受理台共享工单状态</div>';
    $('.main').append(page);const drawer=document.createElement('dialog');drawer.id='dispatch-drawer';drawer.className='dispatch-drawer';drawer.setAttribute('aria-labelledby','drawer-title');drawer.innerHTML='<div class="drawer-layout"><div class="drawer-header"><div><small>人工判定 / DISPATCH</small><h2 id="drawer-title"></h2></div><button class="drawer-close" aria-label="关闭派单详情" data-close-drawer>×</button></div><div class="drawer-body" id="drawer-content"></div><div class="drawer-footer" id="drawer-actions"></div></div>';document.body.append(drawer);
    page.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.dispatchTab){activeTab=b.dataset.dispatchTab;render();}if(b.dataset.openTicket)open(b.dataset.openTicket);if(b.id==='go-reception'){switchRole('受理员');api.showCall('LZ260712-0029');}if(b.id==='dispatch-reset'){api.reset();render();}});
    $('.dispatch-filter').oninput=e=>{filter=e.target.value.trim();render();};
    drawer.addEventListener('input',e=>{if(e.target.matches('[aria-label="搜索承办条目"]')){ruleFilter=e.target.value.trim();candidates();}});
    drawer.addEventListener('change',e=>{if(e.target.name==='dispatch-rule'){choice=e.target.value;candidates();}});
    drawer.addEventListener('click',e=>{if(e.target.closest('[data-close-drawer]'))close();if(e.target.id==='confirm-dispatch'){
      const c=api.getCalls().find(c=>c.ticket_id===ticket.ticket_id),r=rules.find(r=>r.id===choice);if(!c||!manual(c)||!r)return;
      c.dispatchState='dispatched';c.dispatchMethod='manual';c.assignee=r.unit;c.dispatchRule=r.id+' · '+r.name;c.dispatchDeadline=r.time;api.persist();api.render();activeTab='dispatched';render();close();api.notify('已派至'+r.unit+'，结果已同步受理台');
    }});
    drawer.addEventListener('cancel',()=>{setTimeout(()=>previousFocus?.isConnected&&previousFocus.focus(),0);});
    const oldReset=$('.content .reset').onclick;$('.content .reset').onclick=()=>{oldReset();activeTab='awaiting';filter='';$('.dispatch-filter').value='';render();if(role==='受理员')$('.nav span').textContent=api.getCalls().filter(c=>c.status==='pending').length;};
    $('.nav').setAttribute('role','button');$('.nav').tabIndex=0;$('.nav').onclick=()=>{switchRole(role);api.notify(role==='受理员'?'当前为受理台':'当前为人工判定待办');};$('.nav').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('.nav').click();}};
  }
  return {init,switchRole};
})();
