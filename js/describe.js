// Turns what the parser found into the rows shown under the sentence.

const clock = (minutes) => {
  const h = Math.floor(minutes / 60) % 24;
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};
const REPEAT = { daily: 'Every day', weekly: 'Every week', monthly: 'Every month', yearly: 'Every year' };

export function dayName(iso, now) {
  const [y, m, d] = iso.split('-').map(Number);
  const day = Date.UTC(y, m - 1, d);
  const away = Math.round((day - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  const word = (options) => new Date(day).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });
  const full = `${word({ weekday: 'long' })} ${d} ${word({ month: 'long' })}${y === now.getFullYear() ? '' : ` ${y}`}`;
  const near = { '-1': 'Yesterday', 0: 'Today', 1: 'Tomorrow' }[away];
  return near ? `${near}, ${full}` : full;
}

export function describe(sentence, now, parseDateTime, parseAmount) {
  if (!sentence.trim()) return [['Waiting', 'Type something like “kal subah 9 baje”']];
  const when = parseDateTime(sentence, now);
  const amount = parseAmount(when.rest);
  const rows = [];
  if (when.date) {
    let text = dayName(when.date, now);
    if (when.time) {
      const [h, m] = when.time.split(':').map(Number);
      const start = h * 60 + m;
      text += when.minutes ? `, ${clock(start)} to ${clock(start + when.minutes)}` : `, ${clock(start)}`;
    }
    rows.push(['When', text]);
  }
  if (when.repeat !== 'none') rows.push(['Repeats', REPEAT[when.repeat]]);
  if (amount) rows.push(['Amount', `Rs ${amount.value.toLocaleString('en-PK', { maximumFractionDigits: 2 })}`]);
  const what = amount ? amount.rest : when.rest;
  if (!rows.length) return [['Nothing found', 'No date, time or price in that one. Try “parson” or “dhai hazar”.']];
  if (what) rows.push(['What', what]);
  return rows;
}
