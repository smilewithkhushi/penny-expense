import {categories, storageKey, validExpense, createExpense, selectExpenses, summarize, sixMonths, toCSV} from './model.mjs';
const $ = id => document.getElementById(id);
const money = cents => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(cents/100);
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const colors = ['#39785d','#92b49b','#b5a16b','#8c9fb0','#b68f8b','#9c93b5','#749b9d','#9b9f89'];
let expenses = [];
let storageError = '';
try { const saved = localStorage.getItem(storageKey); if (saved) { const parsed = JSON.parse(saved); if (!Array.isArray(parsed) || !parsed.every(validExpense)) throw Error(); expenses = parsed; } } catch { storageError = 'Saved expenses could not be loaded. Existing browser data has not been changed.'; }
$('month').value = localDate().slice(0,7);
for (const name of categories) { $('category').add(new Option(name,name)); $('filter').add(new Option(name,name)); }
function notify(message) { $('toast').textContent = message; $('toast').style.display = 'block'; clearTimeout(notify.timer); notify.timer = setTimeout(() => $('toast').style.display = 'none',5000); }
function persist(next) { if(storageError) { notify(storageError); return false; } try { localStorage.setItem(storageKey,JSON.stringify(next)); expenses = next; return true; } catch { notify('Could not save. Browser storage may be full or unavailable. Your changes were not applied.'); return false; } }
function textElement(tag, content, className) { const el = document.createElement(tag); el.textContent = content; if(className) el.className=className; return el; }
function render() {
  const month = $('month').value;
  if (!/^\d{4}-\d{2}$/.test(month)) return;
  const summary = summarize(expenses,month);
  $('month-total').textContent = money(summary.total); $('all-total').textContent = money(summary.all); $('average').textContent = money(summary.average); $('count').textContent = summary.count;
  $('month-caption').textContent = new Date(month+'-01T12:00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  const months = sixMonths(month); const totals = months.map(m=>summarize(expenses,m).total); const max = Math.max(...totals,1);
  $('bars').replaceChildren(...months.map((m,i)=> { const col=textElement('div','','bar-col'); const value=textElement('span',money(totals[i]),'bar-value'); const bar=textElement('div','','bar'+(m===month?' current':'')); bar.style.height = `${totals[i]/max*75}%`; const label=textElement('span',new Date(m+'-01T12:00:00').toLocaleDateString('en',{month:'short'}),'bar-label'); col.append(value,bar,label); return col; }));
  $('categories').replaceChildren();
  if (!summary.categories.length) $('categories').append(textElement('p','Your category breakdown will appear here once you add an expense.','no-categories'));
  summary.categories.forEach((c,i)=> { const item=textElement('div','','category-item'); const meta=textElement('div','','category-meta'); meta.append(textElement('span',c.name),textElement('span',money(c.total))); const track=textElement('div','','track'); const fill=document.createElement('i'); fill.style.width=`${c.total/summary.total*100}%`; fill.style.background=colors[i%colors.length]; track.append(fill); item.append(meta,track); $('categories').append(item); });
  const selected = selectExpenses(expenses,month,$('filter').value,$('search').value);
  $('rows').replaceChildren(...selected.map(e => { const row=document.createElement('tr'); row.append(textElement('td',e.description)); const category=document.createElement('td'); category.append(textElement('span',e.category,'tag')); row.append(category,textElement('td',new Date(e.date+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})),textElement('td',money(e.cents),'amount')); const actions=document.createElement('td'); const remove=textElement('button','×','delete'); remove.type='button'; remove.setAttribute('aria-label',`Delete ${e.description}`); remove.addEventListener('click',()=>{ if (persist(expenses.filter(item=>item.id!==e.id))) { render(); notify('Expense deleted.'); } }); actions.append(remove); row.append(actions); return row; }));
  $('empty').hidden=selected.length>0;
  const filtered = $('filter').value || $('search').value;
  $('empty').querySelector('h3').textContent=filtered?'No matching expenses.':'A fresh start for your finances.';
  $('empty').querySelector('p').textContent=filtered?'Try a different category or search term.':'Add an expense for this month to see your spending come to life.';
  $('result-count').textContent=selected.length; $('table-caption').textContent=`${selected.length} expense${selected.length===1?'':'s'} shown · ${money(selected.reduce((sum,e)=>sum+e.cents,0))}`;
}
function openForm() { $('expense-form').reset(); $('form-error').textContent=''; $('date').value=$('month').value===localDate().slice(0,7)?localDate():$('month').value+'-01'; $('dialog').showModal(); $('description').focus(); }
$('add').addEventListener('click',openForm); $('empty-add').addEventListener('click',openForm); $('cancel').addEventListener('click',()=>$('dialog').close());
$('expense-form').addEventListener('submit',event=>{ event.preventDefault(); try { const expense=createExpense({description:$('description').value,amount:$('amount').value,date:$('date').value,category:$('category').value}); if(persist([...expenses,expense])) { $('month').value=expense.date.slice(0,7); $('filter').value=''; $('search').value=''; render(); $('dialog').close(); notify('Expense added.'); } } catch(error) { $('form-error').textContent=error.message; } });
['month','filter','search'].forEach(id=>$(id).addEventListener('input',render));
$('export').addEventListener('click',()=>{ const selected=selectExpenses(expenses,$('month').value,$('filter').value,$('search').value); if(!selected.length) return notify('No expenses to export in this view.'); const url=URL.createObjectURL(new Blob(['\uFEFF'+toCSV(selected)],{type:'text/csv;charset=utf-8;'})); const link=document.createElement('a'); link.href=url; link.download=`penny-expenses-${$('month').value}.csv`; link.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); });
render(); if(storageError) notify(storageError);
