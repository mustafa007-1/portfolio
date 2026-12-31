/*
 * JavaScript port of my Kotlin library, Roman Urdu Parser 0.1.0
 * https://github.com/mustafa007-1/roman-urdu-parser (MIT)
 * tests/parser.test.js runs the library's own test sentences against this file.
 */

// ---------- Words (Words.kt) ----------

const SMALL_WORDS = {
  aik: 1, ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chay: 6, chhay: 6, chhe: 6, che: 6,
  saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, no: 9, das: 10, dus: 10, gyarah: 11, gyara: 11, giyarah: 11,
  barah: 12, bara: 12, baarah: 12,
};
const LARGE_WORDS = {
  pandrah: 15, pandra: 15, bees: 20, pachees: 25, pachis: 25, tees: 30, chalees: 40, chalis: 40, pachaas: 50,
  pachas: 50, saath: 60, sattar: 70, assi: 80, navvay: 90, nabbe: 90,
};
const HALF_WORDS = { dairh: 1.5, derh: 1.5, dedh: 1.5, dhai: 2.5, dhaai: 2.5, adhai: 2.5 };

const PLUS_HALF = 'sadhe|saadhe|sarhe|saarhe';
const PLUS_QUARTER = 'sawa';
const MINUS_QUARTER = 'paune|pone|ponay';
const HALF = 'adhe|aadhe|adha|aadha';

/** Longest first, so that "chaar" is not read as "cha". */
const alternatives = (words) => [...words].sort((a, b) => b.length - a.length).join('|');
const SMALL = alternatives(Object.keys(SMALL_WORDS));
const LARGE = alternatives(Object.keys(LARGE_WORDS));
const HALVES = alternatives(Object.keys(HALF_WORDS));

/** The number written as digits or as a word, or null. */
function number(text) {
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text);
  for (const words of [SMALL_WORDS, HALF_WORDS, LARGE_WORDS]) if (Object.hasOwn(words, text)) return words[text];
  return null;
}
const tidy = (text) => text.replace(/\s+/g, ' ').replace(/ ([,.?!])/g, '$1').replace(/^[ ,.-]+|[ ,.-]+$/g, '');
const is = (pattern, text) => new RegExp(`^(?:${pattern})$`).test(text);

// ---------- Dates, as days since 1970 ----------

const DAY = 86400000;
const make = (y, m, d) => Date.UTC(y, m - 1, d) / DAY;
const parts = (day) => {
  const x = new Date(day * DAY);
  return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() };
};
const monthLength = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** Monday is 1, Sunday is 7. */
const weekday = (day) => new Date(day * DAY).getUTCDay() || 7;
function plusMonths(day, n) {
  const { y, m, d } = parts(day);
  const total = y * 12 + (m - 1) + n;
  const year = Math.floor(total / 12);
  const month = total - year * 12 + 1;
  return make(year, month, Math.min(d, monthLength(year, month)));
}
const validDate = (y, m, d) => (m >= 1 && m <= 12 && d >= 1 && d <= monthLength(y, m) ? make(y, m, d) : null);
const nextOrSame = (day, dow) => day + ((dow - weekday(day) + 7) % 7);
const next = (day, dow) => nextOrSame(day + 1, dow);
const previousOrSame = (day, dow) => day - ((weekday(day) - dow + 7) % 7);
const previous = (day, dow) => previousOrSame(day - 1, dow);
const mod = (a, b) => ((a % b) + b) % b;

// ---------- DateTimeParser.kt ----------

const WEEKDAYS = {
  monday: 1, peer: 1, pir: 1, somwar: 1, tuesday: 2, mangal: 2, wednesday: 3, budh: 3, thursday: 4, jumerat: 4,
  jumeraat: 4, jummerat: 4, friday: 5, juma: 5, jumma: 5, jume: 5, jumme: 5, saturday: 6, sanichar: 6, sunday: 7,
  itwar: 7, itwaar: 7,
};
const WEEKDAY_WORDS = alternatives(Object.keys(WEEKDAYS));
const SHORT_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_WORDS =
  'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';

const MORNING = 'subah|subha|morning';
const NOON = 'dopahar|dopeher|dopehar|afternoon';
const EVENING = 'shaam|sham|evening';
const NIGHT = 'raat|night';
const PART = `${MORNING}|${NOON}|${EVENING}|${NIGHT}`;
const BAJE = 'baje|bajay|bajey|bje|bjy';
const NEXT = 'next|agle|aglay|agli';
const LAST = 'last|pichle|pichlay|pichhle|pichli|guzishta';
const MINUTE_UR = 'minutes?|mint|mins?';
const HOUR_UR = 'ghante|ghanta|ghantay|ghanton';
const WEEK_UR = 'hafte|hafta|haftay';
const MONTH_UR = 'mahine|mahina|mahinay|maheene';
const CLOCK = '(\\d{1,2})(?:[.:]([0-5]\\d))?';
const r = String.raw;

/** The sentence, minus the parts already understood. */
class Text {
  constructor(value) { this.value = value; }
  /** If the pattern is found, removes it and returns its groups in lower case. */
  take(pattern) {
    const m = new RegExp(r`(?<![\w/:.-])(?:${pattern})(?![\w/:]|[.-]\d)`, 'i').exec(this.value);
    if (!m) return null;
    this.value = `${this.value.slice(0, m.index)} ${this.value.slice(m.index + m[0].length)}`;
    return Array.from(m, (g) => (g ?? '').toLowerCase());
  }
}

/**
 * Reads a sentence as said at `now`. "Kal" is both yesterday and tomorrow: set `past` for something that already happened.
 * Returns { date: 'YYYY-MM-DD' | null, time: 'HH:MM' | null, minutes, repeat, rest }.
 */
export function parseDateTime(sentence, now = new Date(), past = false) {
  const text = new Text(sentence);
  const today = make(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const nowMinute = now.getHours() * 60 + now.getMinutes();

  const shifted = offset(text);
  if (shifted !== null) {
    const at = nowMinute + shifted;
    return result(today + Math.floor(at / 1440), mod(at, 1440), 0, 'none', text);
  }

  let minute = null;
  let duration = takeLength(text);
  let [date, repeat] = takeRepeat(text, today);

  const tonight = text.take('tonight|aaj raat(?: ko)?') !== null;
  if (tonight) date = today;
  if (date === null) date = takeDate(text, today, past);

  const range = takeRange(text, tonight);
  if (range) {
    [minute, duration] = range;
  } else {
    const t = takeTime(text, tonight);
    if (t) {
      minute = t.minute;
      // "at 8" said at 10 in the morning means tonight
      const over = t.minute <= nowMinute;
      if (t.guessed && !past && t.minute < 720 && over && repeat === 'none' && (date === null || date === today)) minute += 720;
      if (t.nextDay) date = (date ?? today) + 1;
    } else if (tonight) {
      minute = 1200;
    }
  }

  if (minute !== null && date === null && !past) date = minute > nowMinute ? today : today + 1;
  if (date === null && repeat !== 'none') date = today;
  return result(date, minute, duration, repeat, text);
}

const two = (n) => String(n).padStart(2, '0');
function result(day, minute, minutes, repeat, text) {
  const p = day === null ? null : parts(day);
  return {
    date: p && `${p.y}-${two(p.m)}-${two(p.d)}`,
    time: minute === null ? null : `${two(Math.floor(minute / 60))}:${two(minute % 60)}`,
    minutes, repeat, rest: tidy(text.value),
  };
}

// "in 20 minutes", "2 ghante baad", "10 minute pehle"
function offset(text) {
  const count = r`\d{1,3}|${SMALL}|${HALVES}|${HALF}`;
  let m = text.take(r`(?:in|after) (\d{1,3}|an?|half an) (minutes?|mins?|hours?|hrs?)`)
    ?? text.take(`(${count}) (${MINUTE_UR}|${HOUR_UR}) (?:baad|bad|mein|main|me)`);
  if (m) return lengthOf(m[1], m[2]);
  // "meeting se 10 minute pehle" is before the meeting, not before now
  m = text.take(r`(\d{1,3}|an?|half an) (minutes?|mins?|hours?|hrs?) ago`)
    ?? text.take(r`(?<!\bse )(${count}) (${MINUTE_UR}|${HOUR_UR}) (?:pehle|pehlay|pahle)`);
  return m ? -lengthOf(m[1], m[2]) : null;
}

function lengthOf(count, unit) {
  const each = unit.startsWith('m') ? 1 : 60;
  const n = count === 'a' || count === 'an' ? 1 : count === 'half an' || is(HALF, count) ? 0.5 : number(count) ?? 0;
  return Math.trunc(n * each);
}

function takeLength(text) {
  const m = text.take(r`for (\d{1,3}(?:\.5)?|an?|half an) (hours?|hrs?|minutes?|mins?)`)
    ?? text.take(r`(\d{1,3}(?:\.5)?|${SMALL}|${HALVES}|${HALF}) (${HOUR_UR}|${MINUTE_UR}) (?:ke|k) (?:liye|lye|liay)`);
  return m ? lengthOf(m[1], m[2]) : 0;
}

function takeRepeat(text, today) {
  const day = text.take(`(?:every|har) (${WEEKDAY_WORDS})(?: ko)?`);
  if (day) return [nextOrSame(today, WEEKDAYS[day[1]]), 'weekly'];
  const monthly = text.take(r`(?:on )?(?:the )?(\d{1,2})(?:st|nd|rd|th)? (?:of )?(?:every|each) month`)
    ?? text.take(r`har (?:${MONTH_UR}|month) (?:ki |ko )?(\d{1,2})(?: (?:tareekh|tarikh|tareek))?(?: ko)?(?! (?:${BAJE}))`);
  const n = monthly ? Number(monthly[1]) : 0;
  if (n >= 1 && n <= 31) return [nextDayOfMonth(today, n), 'monthly'];

  if (text.take('every ?day|daily|har roz|rozana|roz|har din')) return [null, 'daily'];
  if (text.take(`every week|weekly|har (?:${WEEK_UR})`)) return [null, 'weekly'];
  if (text.take(`every month|monthly|har (?:${MONTH_UR})`)) return [null, 'monthly'];
  if (text.take('every year|yearly|har saal')) return [null, 'yearly'];
  // "har subah 7 baje": the part of the day stays, because it says which 7
  if (text.take(r`(?:har|every)(?= (?:${PART})(?:\W|$))`)) return [null, 'daily'];
  return [null, 'none'];
}

function takeDate(text, today, past) {
  const direction = past ? -1 : 1;
  if (text.take('day after tomorrow')) return today + 2;
  if (text.take('day before yesterday')) return today - 2;
  if (text.take('parson|parso|parsoon|parsun')) return today + 2 * direction;
  if (text.take('tomorrow|tmrw|tmr')) return today + 1;
  if (text.take('yesterday')) return today - 1;
  if (text.take('kal')) return today + direction;
  if (text.take('today|aaj|aj')) return today;

  let m = text.take(r`(?:in|after) (\d{1,3}|a) (days?|weeks?|months?)`)
    ?? text.take(r`(\d{1,3}|${SMALL}) (din|${WEEK_UR}|${MONTH_UR}) (?:baad|bad)`);
  if (m) return shift(today, number(m[1]) ?? 1, m[2]);
  m = text.take(r`(\d{1,3}|a) (days?|weeks?|months?) ago`)
    ?? text.take(r`(?<!\bse )(\d{1,3}|${SMALL}) (din|${WEEK_UR}|${MONTH_UR}) (?:pehle|pehlay|pahle)`);
  if (m) return shift(today, -(number(m[1]) ?? 1), m[2]);
  m = text.take(r`(is|this|${NEXT}|${LAST}) (?:month|${MONTH_UR}) (?:ki |ko )?(\d{1,2})(?: (?:tareekh|tarikh|tareek))?(?: ko)?(?! (?:${BAJE}))`);
  if (m) {
    const { y, m: month } = parts(plusMonths(today, is(NEXT, m[1]) ? 1 : is(LAST, m[1]) ? -1 : 0));
    return validDate(y, month, Number(m[2]));
  }
  if ((m = text.take(`(?:${NEXT}) (week|month|${WEEK_UR}|${MONTH_UR})`))) return shift(today, 1, m[1]);
  if ((m = text.take(`(?:${LAST}) (week|month|${WEEK_UR}|${MONTH_UR})`))) return shift(today, -1, m[1]);

  if ((m = text.take(r`(\d{4})-(\d{1,2})-(\d{1,2})`))) return validDate(Number(m[1]), Number(m[2]), Number(m[3]));
  if ((m = text.take(r`(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?`))) return nearest(m[3], Number(m[2]), Number(m[1]), today, past);
  let named = text.take(r`(?:on )?(?:the )?(\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MONTH_WORDS})(?:,? (\d{4}))?(?: ko)?`);
  if (!named && (m = text.take(r`(?:on )?(${MONTH_WORDS}) (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?`))) named = [m[0], m[2], m[1], m[3]];
  if (named) return nearest(named[3], MONTHS.indexOf(named[2].slice(0, 3)) + 1, Number(named[1]), today, past);

  m = text.take(r`(?:on )?the (\d{1,2})(?:st|nd|rd|th)`)
    ?? text.take(r`(\d{1,2}|${SMALL}|${LARGE}) (?:tareekh|tarikh|tareek)(?: ko)?`);
  if (m) {
    const day = number(m[1]);
    if (day === null || day < 1 || day > 31) return null;
    return past ? lastDayOfMonth(today, day) : nextDayOfMonth(today, day);
  }

  let word;
  let day;
  if ((m = text.take(`(?:(on|this|is|coming|${NEXT}|${LAST}) )?(${WEEKDAY_WORDS})(?: ko| ke din)?`))) {
    word = m[1];
    day = WEEKDAYS[m[2]];
  } else {
    m = text.take('(on|this|next|last) (mon|tue|tues|wed|thu|thurs|fri|sat|sun)');
    if (!m) return null;
    word = m[1];
    day = SHORT_DAYS.indexOf(m[2].slice(0, 3)) + 1;
  }
  if (is(LAST, word)) return previous(today, day);
  if (is(NEXT, word) || !past) return next(today, day);
  return previousOrSame(today, day);
}

function shift(today, n, unit) {
  if (unit[0] === 'd') return today + n;
  if (unit[0] === 'w' || unit[0] === 'h') return today + 7 * n;
  return plusMonths(today, n);
}

/** Without a year: the next such day, or the last one for `past`. */
function nearest(year, month, day, today, past) {
  if (year) return validDate(Number(year), month, day);
  const { y } = parts(today);
  for (let i = 0; i <= 8; i++) {
    const at = validDate(past ? y - i : y + i, month, day);
    if (at !== null && (past ? at <= today : at >= today)) return at;
  }
  return null;
}
function dayOfMonth(today, day, step, fits) {
  const first = today - parts(today).d + 1;
  for (let i = 0; ; i += step) {
    const month = plusMonths(first, i);
    const { y, m } = parts(month);
    if (day <= monthLength(y, m) && fits(month + day - 1)) return month + day - 1;
  }
}
const nextDayOfMonth = (today, day) => dayOfMonth(today, day, 1, (d) => d >= today);
const lastDayOfMonth = (today, day) => dayOfMonth(today, day, -1, (d) => d <= today);

/** Start and length in minutes: "3 se 5 baje", "shaam paanch se saat baje tak", "11 to 1pm". */
function takeRange(text, tonight) {
  const u = text.take(r`(?:(${PART})(?: ko| ke| ki| mein| me)? )?(\d{1,2}|${SMALL})(?::([0-5]\d))? (?:${BAJE} )?se (\d{1,2}|${SMALL})(?::([0-5]\d))? (?:${BAJE})(?: tak)?(?: (${PART})(?: ko)?)?`);
  if (u) {
    const part = u[1] || u[6] || (tonight ? 'raat' : '');
    return between(clock(hour(u[2]), u[3], null, part), clock(hour(u[4]), u[5], null, part));
  }
  const e = text.take(`(?:from )?${CLOCK} ?(am|pm)? ?(?:to|-|se) ?${CLOCK} ?(am|pm)(?: tak)?`);
  if (!e) return null;
  const end = clock(Number(e[4]), e[5], e[6], null);
  const start = clock(Number(e[1]), e[2], e[3] || e[6], null);
  // "11 to 1pm" starts in the morning
  const early = start !== null && end !== null && start > end && start >= 720 && !e[3];
  return between(early ? start - 720 : start, end);
}
// "9 se 5 baje" ends in the afternoon, "raat 10 se 2 baje" after midnight
const between = (start, end) => (start === null || end === null ? null : [start, mod(end - start, 1440)]);
const hour = (text) => Math.trunc(number(text) ?? 99);
const time = (minute, { guessed = false, nextDay = false } = {}) => (minute === null ? null : { minute, guessed, nextDay });

function takeTime(text, tonight) {
  // "sadhe 4 baje" = 4:30, "sawa 4" = 4:15, "paune 4" = 3:45
  const before = `(?:(${PART})(?: ko| ke| ki| mein| me)? )?`;
  const after = `(?: (${PART})(?: ko)?)?`;
  let m = text.take(r`${before}(${PLUS_HALF}|${PLUS_QUARTER}|${MINUS_QUARTER}) (\d{1,2}|(?:${SMALL})(?= (?:${BAJE})))(?: (?:${BAJE}))?${after}`);
  if (m) {
    const part = m[1] || m[4] || (tonight ? 'raat' : '');
    const add = is(PLUS_QUARTER, m[2]) ? 15 : is(MINUS_QUARTER, m[2]) ? -15 : 30;
    const at = clock(hour(m[3]), '', null, part);
    return at === null ? null : time(mod(at + add, 1440), { guessed: !part });
  }
  // "dairh baje" = 1:30, "dhai baje" = 2:30, "paanch baje" = 5:00
  m = text.take(`${before}(${SMALL}|${HALVES}) (?:${BAJE})${after}`);
  if (m) {
    const part = m[1] || m[3] || (tonight ? 'raat' : '');
    const n = number(m[2]);
    return time(clock(Math.trunc(n), n % 1 === 0 ? '' : '30', null, part), { guessed: !part, nextDay: n === 12 && is(NIGHT, part) });
  }
  m = text.take(r`(?:at |by |around )?${CLOCK} ?(am|pm|a\.m\.|p\.m\.)`) ?? text.take(`(?:at |by |around )?${CLOCK} ?(am|pm)`);
  if (m) return time(clock(Number(m[1]), m[2], m[3].replaceAll('.', ''), null));

  let p = text.take(`(?:at |in the )?(${PART})(?: ko| ke| ki| mein| me)?(?: at)? ${CLOCK}(?: (?:${BAJE}))?`);
  if (!p && (m = text.take(`(?:at )?${CLOCK}(?: (?:${BAJE}))?(?: (?:in the|at))? (${PART})(?: ko)?`))) p = [m[0], m[3], m[1], m[2]];
  if (p) return time(clock(Number(p[2]), p[3], null, p[1]), { nextDay: p[2] === '12' && is(NIGHT, p[1]) });

  m = text.take(`(?:at |by |around )?${CLOCK} (?:${BAJE}|o'?clock)`)
    ?? text.take(`(?:at|by|around) ${CLOCK}`)
    ?? text.take(r`(\d{1,2}):([0-5]\d)`);
  if (m) return time(clock(Number(m[1]), m[2], null, tonight ? 'raat' : null), { guessed: !tonight && Number(m[1]) <= 12 });
  if (text.take('(?:at )?noon')) return time(720);
  if (text.take('(?:at )?midnight')) return time(0, { nextDay: true });
  m = text.take(`(?:in the |at )?(${PART})(?: ko)?`);
  if (!m) return null;
  return time(is(MORNING, m[1]) ? 540 : is(NOON, m[1]) ? 840 : is(EVENING, m[1]) ? 1080 : 1260);
}

/** Minutes after midnight. Without am, pm or a part of the day, 1 to 6 means the afternoon. */
function clock(h, minuteText, half, part) {
  if (h > 23 || (half && (h < 1 || h > 12))) return null;
  let at;
  if (half === 'am') at = h % 12;
  else if (half === 'pm') at = (h % 12) + 12;
  else if (h > 12 || h === 0) at = h;
  else if (!part) at = h <= 6 ? h + 12 : h;
  else if (is(MORNING, part)) at = h % 12;
  else if (is(NOON, part)) at = h >= 10 ? h : h + 12;
  else if (is(EVENING, part)) at = (h % 12) + 12;
  else at = h === 12 ? 0 : h >= 6 ? h + 12 : h; // night: 1 to 5 is after midnight
  return at * 60 + (Number(minuteText) || 0);
}

// ---------- AmountParser.kt ----------

const CURRENCY_BEFORE = r`rs\.?|pkr|₨`;
const CURRENCY_AFTER = r`rs\.?|pkr|rupees|rupee|rupay|rupaye|rupaiye|rupe|rupiya|₨|/-`;
const UNITS = { sau: 1e2, sou: 1e2, k: 1e3, hazar: 1e3, hazaar: 1e3, lakh: 1e5, lac: 1e5, crore: 1e7, karor: 1e7 };
const UNIT = 'sau|sou|hazaar|hazar|lakh|lac|crore|karor';
/** "5 kg aata 1200" costs 1200, not 5. */
const MEASURE = 'kg|kgs|kilo|gram|grams|g|gm|litre|litres|liter|liters|ltr|l|km|darjan|dozen|pcs|piece|packet|packets|percent|%';
const NOT_MONEY = 'baje|bajay|bajey|bje|bjy|din|ghante|ghanta|ghantay|minutes?|mint|hafte|mahine|tareekh|tarikh|am|pm';
const DIGITS = r`\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d{1,12}(?:\.\d{1,2})?`;
const WORD = `${SMALL}|${LARGE}|${HALVES}`;
const FRACTION = `${PLUS_HALF}|${PLUS_QUARTER}|${MINUS_QUARTER}|${HALF}`;
/** One step, such as "sadhe teen hazar", then the end of "2 hazar 500". */
const STEP = `(?:(?:(?:${FRACTION}) )?(?:${DIGITS}|${WORD}) ?(?:${UNIT})|(?:${FRACTION}) (?:${UNIT}))`;
const TAIL = r`(?: (?:\d{2,3}|${LARGE})(?! ?(?:${NOT_MONEY}|${MEASURE}|${UNIT})\b))`;
const AMOUNT = r`(?<![\w.:/-])(?<!\b0\d{3} )(?!0\d{2,3}[ -]?\d{6,8}\b)(?:(${CURRENCY_BEFORE}) ?)?(?:(${STEP}(?: ${STEP})*${TAIL}?)|(${DIGITS}) ?(k)|(${DIGITS})|(${WORD}|${UNIT})(?= (?:${CURRENCY_AFTER})))`
  + r`(?: ?(${CURRENCY_AFTER}))?(?![\w:]|/\d|-\d|,\d|\.\d| ?(?:${MEASURE})(?![\w]))`;

const digits = (text) => Number(text.replaceAll(',', ''));
const cents = (n) => Math.round(n * 100) / 100;

/** The most likely amount as { value, hasCurrency, rest }, or null. One with a currency wins over a bare number. */
export function parseAmount(sentence) {
  const all = parseAmounts(sentence);
  return all.find((a) => a.hasCurrency) ?? all[0] ?? null;
}

export function parseAmounts(sentence) {
  const found = [];
  for (const m of sentence.matchAll(new RegExp(AMOUNT, 'gi'))) {
    const g = Array.from(m, (x) => (x ?? '').toLowerCase());
    const value = cents(g[2] ? steps(g[2]) : g[3] ? digits(g[3]) * 1000 : g[5] ? digits(g[5]) : UNITS[g[6]] ?? number(g[6]) ?? 0);
    if (value <= 0) continue;
    const rest = `${sentence.slice(0, m.index)} ${sentence.slice(m.index + m[0].length)}`;
    found.push({ value, hasCurrency: Boolean(g[1] || g[7]), rest: tidy(rest) });
  }
  return found;
}

function steps(text) {
  let sum = 0;
  let end = 0;
  for (const m of text.matchAll(new RegExp(`(?:(${FRACTION}) )?(?:(${DIGITS}|${WORD}) ?)?(${UNIT})`, 'gi'))) {
    const [, fraction, count, unit] = m;
    const n = count ? number(count) ?? digits(count) : null;
    const size = !fraction ? n ?? 1
      : is(PLUS_HALF, fraction) ? (n ?? 1) + 0.5
      : is(PLUS_QUARTER, fraction) ? (n ?? 1) + 0.25
      : is(MINUS_QUARTER, fraction) ? (n ?? 1) - 0.25
      : 0.5; // "aadha lakh"
    sum += size * UNITS[unit];
    end = m.index + m[0].length;
  }
  const last = text.slice(end).trim();
  return last ? sum + (number(last) ?? 0) : sum;
}
