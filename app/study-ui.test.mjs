import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setImmediate as tick } from 'node:timers/promises';
import test from 'node:test';
import { installStudy } from './study-ui.mjs';

class Element extends EventTarget {
  constructor(tag = 'div') {
    super();
    this.tag = tag;
    this.textContent = '';
    this.children = [];
  }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute() {}
  removeAttribute() {}
  showModal() { this.open = true; }
  close() { this.open = false; this.dispatchEvent(new Event('close')); }
  click() { this.dispatchEvent(new Event('click')); }
  text() { return [this.textContent, ...this.children.map(node => node.text())].join(' '); }
}

test('saved visit distinguishes loading, retry, unavailable and ready; previous panels cannot supply a link', async t => {
  const open = new Element('button');
  const dialog = new Element('dialog');
  const panel = new Element();
  const status = new Element();
  dialog.querySelector = () => new Element('button');
  const elements = { '#study-open': open, '#study-dialog': dialog, '#study-panel': panel, '#study-status': status };
  const studyId = randomUUID();
  const saved = { phase: 'saved', studyId, capability: 'synthetic', contact: 'test@example.invalid' };
  let record = JSON.stringify(saved);
  const requests = [];
  const globals = {
    document: { querySelector: id => elements[id], createElement: tag => new Element(tag) },
    window: new EventTarget(),
    navigator: {},
    localStorage: { getItem: () => record, setItem: (_, value) => { record = value; } },
    fetch: () => new Promise((resolve, reject) => requests.push({ resolve, reject }))
  };
  for (const [name, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => original ? Object.defineProperty(globalThis, name, original) : Reflect.deleteProperty(globalThis, name));
  }
  installStudy({});
  const link = () => panel.children.find(node => node.tag === 'a');
  const retry = () => panel.children.find(node => node.textContent === 'Check form link again').click();
  const acknowledge = async (formUrl, id = studyId) => {
    requests.shift().resolve({ ok: true, json: async () => ({ saved: true, studyId: id, formUrl }) });
    await tick();
  };
  const url = 'https://docs.google.com/forms/d/e/test-fixture/viewform?entry.1=' + studyId;
  open.click();
  await tick();
  assert.match(panel.text(), /Checking the Part 2 link/);
  assert.doesNotMatch(panel.text(), /unavailable|not configured/);
  dialog.close();
  open.click();
  await acknowledge(url);
  assert.equal(link(), undefined);
  assert.match(panel.text(), /Checking the Part 2 link/);
  requests.shift().reject(Error('offline'));
  await tick();
  assert.match(panel.text(), /Unable to check/);
  retry();
  await tick();
  await acknowledge(null);
  assert.match(panel.text(), /not configured/);
  retry();
  await tick();
  await acknowledge(url, randomUUID());
  assert.equal(link(), undefined);
  assert.match(panel.text(), /Unable to check/);
  retry();
  await tick();
  await acknowledge(url.replace(studyId, randomUUID()));
  assert.equal(link(), undefined);
  retry();
  await tick();
  await acknowledge(url);
  assert.ok(link()?.href === url);
  assert.equal(link().referrerPolicy, 'no-referrer');
  retry();
  await tick();
  record = JSON.stringify({ studyId, phase: 'withdrawn' });
  window.dispatchEvent(Object.assign(new Event('storage'), { key: 'nc.study.P2-HYBRID-1' }));
  await acknowledge(url);
  assert.equal(link(), undefined);
  assert.match(panel.text(), /was withdrawn/);
  assert.match(panel.text(), /novelcurator\.feedback@gmail\.com/);
  assert.equal(JSON.parse(record).phase, 'withdrawn');
});
