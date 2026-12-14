import { createDailyCheck, importRoster, markPhone, missingStudents } from './phone-checker.js';
import { TEST_ROSTER } from './test-roster.js';

const CHECK_KEY = 'faxehus-phone-checker:daily-check:v3';
const CLASS_ORDER = ['Green', 'Red', 'Blue', 'Yellow'];
const $ = selector => document.querySelector(selector);
const roster = importRoster(TEST_ROSTER.map(([className, position, slotCode, name]) => ({ className, position, slotCode, name })));
let check = load(CHECK_KEY, null);
let selectedClass = '';

function today() { return new Intl.DateTimeFormat('en-CA').format(new Date()); }
function load(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function ensureCheck() {
  if (!check || check.date !== today()) {
    check = createDailyCheck(today(), roster);
    save(CHECK_KEY, check);
  }
}
function classRoster() { return roster.filter(student => student.className === selectedClass).sort((a, b) => a.position - b.position); }
function remaining() { return classRoster().filter(student => check.statuses[student.id] === 'unknown'); }
function renderColours() {
  $('#class-tabs').replaceChildren(...CLASS_ORDER.map(className => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = className;
    button.className = `class-tab ${className.toLowerCase()}`;
    button.addEventListener('click', () => { selectedClass = className; render(); });
    return button;
  }));
}
function render() {
  ensureCheck();
  const checking = Boolean(selectedClass);
  $('#class-card').classList.toggle('hidden', checking);
  $('#check-card').classList.toggle('hidden', !checking);
  $('#report-card').classList.add('hidden');
  $('#screen-description').textContent = checking ? `${selectedClass} list` : 'Choose a colour to start.';
  if (!checking) { renderColours(); return; }

  const rows = classRoster();
  const pending = remaining();
  $('#progress-label').textContent = `${rows.length - pending.length} / ${rows.length}`;
  if (!pending.length) {
    $('#check-card').classList.add('hidden');
    $('#report-card').classList.remove('hidden');
    renderReport();
    return;
  }
  // The nightly check follows the numbered positions on the printed list, not the room/place code.
  $('#phone-number').textContent = pending[0].position;
}
function renderReport() {
  const missing = missingStudents(check, roster).filter(student => student.className === selectedClass);
  $('#report-summary').textContent = missing.length ? `${missing.length} phone${missing.length === 1 ? '' : 's'} missing from ${selectedClass}.` : `No phones missing from ${selectedClass}.`;
  $('#missing-list').replaceChildren(...missing.map(student => {
    const li = document.createElement('li');
    li.textContent = `${student.slotCode} · ${student.name}`;
    return li;
  }));
}
function record(status) {
  const current = remaining()[0];
  if (!current) return;
  check = markPhone(check, current.id, status);
  save(CHECK_KEY, check);
  render();
}

$('#back-to-colours').addEventListener('click', () => { selectedClass = ''; render(); });
$('#mark-yes').addEventListener('click', () => record('yes'));
$('#mark-no').addEventListener('click', () => record('no'));
$('#restart-check').addEventListener('click', () => {
  for (const student of classRoster()) check.statuses[student.id] = 'unknown';
  save(CHECK_KEY, check);
  render();
});
$('#copy-report').addEventListener('click', async () => {
  const missing = missingStudents(check, roster).filter(student => student.className === selectedClass);
  const text = missing.length ? `Missing phones — ${selectedClass}\n${missing.map(s => `${s.slotCode} · ${s.name}`).join('\n')}` : `Missing phones — ${selectedClass}\nNone.`;
  try { await navigator.clipboard.writeText(text); $('#copy-status').textContent = 'List copied.'; } catch { $('#copy-status').textContent = 'Could not copy automatically.'; }
});

render();
