import { createDailyCheck, importRoster, markPhone, missingStudents } from './phone-checker.js';
import { TEST_ROSTER } from './test-roster.js';

const ROSTER_KEY = 'faxehus-phone-checker:roster:v2';
const CHECK_KEY = 'faxehus-phone-checker:daily-check:v2';
const CLASS_ORDER = ['Green', 'Red', 'Blue', 'Yellow'];
const DEMO_ROWS = TEST_ROSTER;
const $ = selector => document.querySelector(selector);
let roster = load(ROSTER_KEY, []);
let check = load(CHECK_KEY, null);
let selectedClass = '';

function today() { return new Intl.DateTimeFormat('en-CA').format(new Date()); }
function load(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function classes() { return CLASS_ORDER.filter(name => roster.some(student => student.className === name)); }
function selectedRoster() { return roster.filter(student => student.className === selectedClass).sort((a, b) => a.position - b.position); }
function unresolvedStudents() { return selectedRoster().filter(student => check.statuses[student.id] === 'unknown'); }
function ensureCheck() {
  if (roster.length && (!check || check.date !== today())) {
    check = createDailyCheck(today(), roster);
    save(CHECK_KEY, check);
  }
}
function renderTabs() {
  const tabs = $('#class-tabs');
  tabs.replaceChildren(...classes().map(className => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = className;
    button.className = `class-tab ${className.toLowerCase()}${selectedClass === className ? ' active' : ''}`;
    button.addEventListener('click', () => { selectedClass = className; render(); });
    return button;
  }));
}
function render() {
  const hasRoster = roster.length > 0;
  $('#class-card').classList.toggle('hidden', !hasRoster);
  $('#check-card').classList.toggle('hidden', !hasRoster || !selectedClass);
  $('#report-card').classList.toggle('hidden', !hasRoster);
  $('#roster-status').textContent = hasRoster ? `${roster.length} testpladser er gemt lokalt i denne browser.` : '';
  if (!hasRoster) return;
  ensureCheck();
  if (!selectedClass || !classes().includes(selectedClass)) selectedClass = classes()[0];
  renderTabs();
  $('#check-date').textContent = `${selectedClass} · ${new Intl.DateTimeFormat('da-DK', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}`;
  const classRoster = selectedRoster();
  const pending = unresolvedStudents();
  const completed = classRoster.length - pending.length;
  $('#progress-bar').style.width = `${classRoster.length ? (completed / classRoster.length) * 100 : 0}%`;
  $('#progress-label').textContent = `${completed} af ${classRoster.length} telefonpladser er gennemgået i ${selectedClass}.`;
  if (pending.length) {
    const current = pending[0];
    $('#phone-number').textContent = current.slotCode;
    $('#student-name').textContent = current.name;
    $('#position-label').textContent = `Position ${current.position} · ${current.className}`;
    $('.phone-prompt').classList.remove('hidden');
    $('.actions').classList.remove('hidden');
  } else {
    $('#phone-number').textContent = 'Færdig';
    $('#student-name').textContent = `Alle telefonpladser i ${selectedClass} er vurderet.`;
    $('#position-label').textContent = '';
    $('.actions').classList.add('hidden');
  }
  const missing = missingStudents(check, roster);
  $('#report-summary').textContent = missing.length ? `${missing.length} telefon${missing.length === 1 ? '' : 'er'} er markeret som manglende på tværs af alle fire klasser.` : 'Ingen telefoner er markeret som manglende.';
  $('#missing-list').replaceChildren(...missing.map(student => {
    const li = document.createElement('li');
    li.textContent = `${student.className} · position ${student.position} · ${student.slotCode} · ${student.name}`;
    return li;
  }));
}
function record(status) {
  const pending = unresolvedStudents();
  if (!pending.length) return;
  check = markPhone(check, pending[0].id, status);
  save(CHECK_KEY, check);
  render();
}
function parseRows(text) {
  return text.split('\n').filter(line => line.trim()).map((line, index) => {
    const [className, position, slotCode, ...name] = line.split('|').map(part => part.trim());
    if (name.length === 0) throw new Error(`Forkert format på linje ${index + 1}`);
    return { className, position: Number(position), slotCode, name: name.join(' | ') };
  });
}
function saveRoster(rows) {
  roster = importRoster(rows);
  check = createDailyCheck(today(), roster);
  selectedClass = classes()[0] ?? '';
  save(ROSTER_KEY, roster); save(CHECK_KEY, check);
  $('#roster-error').textContent = '';
  render();
}
$('#import-roster').addEventListener('click', () => { try { saveRoster(parseRows($('#roster-input').value)); } catch (error) { $('#roster-error').textContent = error.message; } });
$('#load-demo').addEventListener('click', () => { $('#roster-input').value = DEMO_ROWS.map(row => row.join(' | ')).join('\n'); saveRoster(DEMO_ROWS.map(([className, position, slotCode, name]) => ({ className, position, slotCode, name }))); });
$('#clear-roster').addEventListener('click', () => { if (!confirm('Slet den lokale testliste og dagens status?')) return; localStorage.removeItem(ROSTER_KEY); localStorage.removeItem(CHECK_KEY); roster = []; check = null; selectedClass = ''; $('#roster-input').value = ''; render(); });
$('#restart-check').addEventListener('click', () => { if (!confirm('Start dagens check forfra for alle klasser?')) return; check = createDailyCheck(today(), roster); save(CHECK_KEY, check); render(); });
$('#mark-yes').addEventListener('click', () => record('yes'));
$('#mark-no').addEventListener('click', () => record('no'));
$('#mark-excused').addEventListener('click', () => record('excused'));
$('#copy-report').addEventListener('click', async () => {
  const missing = missingStudents(check, roster);
  const text = missing.length ? `Manglende telefoner — ${check.date}\n${missing.map(s => `${s.className} · position ${s.position} · ${s.slotCode} · ${s.name}`).join('\n')}` : `Manglende telefoner — ${check.date}\nIngen.`;
  try { await navigator.clipboard.writeText(text); $('#copy-status').textContent = 'Listen er kopieret.'; } catch { $('#copy-status').textContent = 'Kunne ikke kopiere listen. Markér og kopiér manuelt.'; }
});
render();
