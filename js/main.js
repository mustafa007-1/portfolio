import { parseDateTime, parseAmount } from './parser.js';
import { describe } from './describe.js';
import { addDepth } from './depth.js';

const $ = (selector) => document.querySelector(selector);

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const saver = navigator.connection?.saveData;

// ---------- The 3D layer. If a device can't draw it, the page keeps its plain round portrait. ----------

if (!saver) {
  import('./scene.js')
    .then((scene) => scene.start($('#space'), { still: calm.matches }))
    .catch((error) => { document.documentElement.classList.remove('three'); console.info('Showing the page without 3D:', error.message); });
}
if (!calm.matches) addDepth();

// ---------- Say it the way you talk ----------

const input = $('#sentence');
const answer = $('#answer');

function show() {
  const rows = describe(input.value, new Date(), parseDateTime, parseAmount);
  answer.replaceChildren(...rows.map(([label, text]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = text;
    row.append(dt, dd);
    return row;
  }));
}
input.addEventListener('input', show);
$('#examples').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  input.value = button.textContent;
  show();
});
show();

// ---------- Ads: a silent clip while a poster is on screen, the whole ad with sound on a click ----------

const watcher = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const video = target.querySelector('video');
    if (isIntersecting && !calm.matches && !saver) {
      video.play().then(() => target.classList.add('playing')).catch(() => {});
    } else {
      video.pause();
    }
  }
}, { threshold: 0.6 });

const film = $('#film');
const player = film.querySelector('video');
for (const poster of document.querySelectorAll('.poster')) {
  watcher.observe(poster);
  poster.addEventListener('click', () => {
    $('#film-title').textContent = poster.dataset.title;
    player.poster = `assets/${poster.dataset.film}.webp`;
    player.src = `assets/${poster.dataset.film}-ad.mp4`;
    film.showModal();
    player.play().catch(() => {});
  });
}
$('#film-close').addEventListener('click', () => film.close());
film.addEventListener('click', (e) => { if (e.target === film) film.close(); });
film.addEventListener('close', () => { player.pause(); player.removeAttribute('src'); player.load(); });

// ---------- Which section is on screen ----------

const links = new Map([...document.querySelectorAll('.bar nav a')].map((a) => [a.hash.slice(1), a]));
const spy = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting) links.get(target.id).setAttribute('aria-current', 'true');
    else links.get(target.id).removeAttribute('aria-current');
  }
}, { rootMargin: '-45% 0px -54%' });
for (const id of links.keys()) spy.observe(document.getElementById(id));

// ---------- Contact ----------

const EMAIL = 'mustafarajpoot578@gmail.com';
$('#copy').addEventListener('click', async (e) => {
  try {
    await navigator.clipboard.writeText(EMAIL);
    e.target.textContent = 'Copied';
  } catch {
    e.target.textContent = 'Select the address to copy it';
  }
  setTimeout(() => { e.target.textContent = 'Copy'; }, 2500);
});
$('#form').addEventListener('submit', (e) => {
  e.preventDefault();
  const { name, message } = Object.fromEntries(new FormData(e.target));
  const subject = encodeURIComponent(`Message from ${name.trim()}`);
  location.href = `mailto:${EMAIL}?subject=${subject}&body=${encodeURIComponent(`${message.trim()}\n\n${name.trim()}`)}`;
  $('#hint').textContent = `If no email app opened, write to ${EMAIL}.`;
});
