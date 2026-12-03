export const categories = ['Food & drinks', 'Groceries', 'Transport', 'Shopping', 'Bills & utilities', 'Health', 'Entertainment', 'Other'];
export const storageKey = 'penny.expenses.v1';
export function validExpense(e) {
  return !!e && typeof e.id === 'string' && typeof e.description === 'string' && e.description.trim().length > 0 && e.description.length <= 100 && Number.isSafeInteger(e.cents) && e.cents > 0 && e.cents <= 99999999900 && categories.includes(e.category) && validDate(e.date);
}
export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T12:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}
export function createExpense({description, amount, date, category}, id = crypto.randomUUID()) {
  const value = String(amount);
  if (!/^\d+(\.\d{1,2})?$/.test(value)) throw new Error('Enter a positive amount with up to two decimal places.');
  const expense = {id, description: description.trim(), cents: Math.round(Number(value) * 100), date, category};
  if (!validExpense(expense)) throw new Error('Check the description, amount, date, and category.');
  return expense;
}
export function selectExpenses(expenses, month, category = '', query = '') {
  return expenses.filter(e => e.date.startsWith(month) && (!category || e.category === category) && e.description.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b) => b.date.localeCompare(a.date));
}
export function summarize(expenses, month) {
  const monthly = selectExpenses(expenses, month);
  const total = monthly.reduce((sum,e) => sum + e.cents, 0);
  const [year,m] = month.split('-').map(Number);
  return {total, all: expenses.reduce((sum,e) => sum + e.cents, 0), count: monthly.length, average: total / new Date(year,m,0).getDate(), categories: categories.map(name => ({name, total: monthly.filter(e => e.category === name).reduce((sum,e) => sum + e.cents,0)})).filter(c => c.total > 0).sort((a,b) => b.total-a.total)};
}
export function sixMonths(month) {
  const [year,m] = month.split('-').map(Number);
  return Array.from({length:6},(_,i) => { const d = new Date(year,m-6+i,1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; });
}
export function toCSV(expenses) {
  const cell = value => '"' + String(value).replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"','""') + '"';
  return ['Description,Category,Date,Amount (INR)', ...expenses.map(e => [e.description,e.category,e.date,(e.cents/100).toFixed(2)].map(cell).join(','))].join('\r\n');
}
