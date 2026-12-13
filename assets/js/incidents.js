'use strict';
let incidents=getData('incidents');
const table=document.querySelector('#incidentTable');
const filters={sla:document.querySelector('#slaFilter'),status:document.querySelector('#statusFilter'),priority:document.querySelector('#priorityFilter'),search:document.querySelector('#incidentSearch')};
function renderIncidents(){
 const search=filters.search.value.trim().toLocaleLowerCase('ru');
 const now = Date.now();
 const list = incidents.filter(item =>
   (filters.status.value === 'all' || item.status === filters.status.value) &&
   (filters.priority.value === 'all' || item.priority === filters.priority.value) &&
   (filters.sla.value === 'all' || getSlaState(item, settings, now) === filters.sla.value) &&
   (!search || (item.title + ' ' + item.id).toLocaleLowerCase('ru').includes(search))
 );
 document.querySelector('#incidentCount').textContent=`Показано: ${list.length} из ${incidents.length}`;
 table.innerHTML=list.length?list.map(i=>{const sla=getSlaState(i, settings, now);const limit=settings.slaHours[i.priority];return `<tr><td><strong>${escapeHTML(i.title)}</strong><span class="subtext">${escapeHTML(i.id)}</span></td><td>${badge(safeValue('priority',i.priority),i.priority==='critical'?'red':i.priority==='high'?'orange':'blue')}</td><td>${badge(safeValue('incidentStatus',i.status),i.status==='resolved'?'green':'neutral')}</td><td class="no-wrap">${formatDateTime(i.createdAt)}</td><td>${badge(safeValue('sla',sla),sla==='breached'?'red':sla==='met'?'green':'blue')}<span class="subtext">${Number.isFinite(limit) ? 'Лимит: ' + limit + ' ч' : 'Проверьте приоритет'}</span></td><td><div class="row-actions">${i.status==='new'?`<button class="small-button" type="button" data-action="start" data-id="${escapeHTML(i.id)}">В работу</button>`:''}${i.status!=='resolved'?`<button class="small-button success" type="button" data-action="resolve" data-id="${escapeHTML(i.id)}">Решить</button>`:'<span class="subtext">Закрыт</span>'}</div></td></tr>`;}).join(''):'<tr><td colspan="6" class="empty">Обращений по этим условиям нет</td></tr>';
}
Object.values(filters).forEach(el=>el.addEventListener(el.tagName==='INPUT'?'input':'change',renderIncidents));
document.querySelector('#incidentForm').addEventListener('submit',e=>{
 e.preventDefault();const input=document.querySelector('#incidentTitle'),error=document.querySelector('#incidentError'),title=input.value.trim();error.textContent='';input.removeAttribute('aria-invalid');
 if(!title){error.textContent='Введите название обращения.';input.setAttribute('aria-invalid','true');input.focus();return;}
 const f=new FormData(e.currentTarget);const next=[{id:nextId('INC',incidents),title,priority:f.get('priority'),status:'new',createdAt:new Date().toISOString(),resolvedAt:null}, ...incidents];
 if(saveData('incidents',next)){incidents=next;e.currentTarget.reset();filters.sla.value='all';filters.status.value='all';filters.priority.value='all';filters.search.value='';renderIncidents();notify('Инцидент зарегистрирован');document.dispatchEvent(new Event('ssh:saved'));}
});
table.addEventListener('click',e=>{
 const button=e.target.closest('button[data-action]');if(!button)return;const item=incidents.find(x=>x.id===button.dataset.id);if(!item||item.status==='resolved')return;
 const updated = {...item};
 if (button.dataset.action === 'start') updated.status = 'in_progress';
 else if (button.dataset.action === 'resolve') {
   updated.status = 'resolved';
   updated.resolvedAt = new Date().toISOString();
 } else return;
 const next = incidents.map(row => row === item ? updated : row);
 if (saveData('incidents',next)) {
   incidents = next;
   renderIncidents();
   notify('Статус обращения обновлён');
 }
});
renderIncidents();
