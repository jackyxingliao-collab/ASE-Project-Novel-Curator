import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import test from 'node:test';
import { createStudyApi, hybridQuestionVersion } from './api.mjs';
import { createMemoryStudyStore } from './memory-store.mjs';
import { consentContact, consentRetentionDate, consentVersion } from '../../study/consent.mjs';

const template = 'https://docs.google.com/forms/d/e/fixture-form/viewform?usp=pp_url&entry.123=STUDY_CODE';
const exportToken = 'synthetic-export-token';
const versions = { build: 'test-build', catalogueVersion: 'SYNTHETIC-1', questionVersion: hybridQuestionVersion };
const blank = { q1: null, q2: null, q3: null, q4: null, q5: null, q6: null, q7: null, q8: null, q9: null };

function fixture(options = {}) {
  const api = createStudyApi({
    store: createMemoryStudyStore(),
    catalogue: { catalogueVersion: versions.catalogueVersion, novels: [{ id: 'test-1' }] },
    build: versions.build,
    formTemplate: template,
    retentionDate: '2099-12-31',
    studyContact: 'research@example.invalid',
    exportToken,
    ...options,
  });
  const studyId = randomUUID();
  const capability = randomBytes(32).toString('hex');
  const start = { studyId, ...versions, consentVersion, consent: true, eligible: true, previous: 'No', route: 'direct', campaign: 'DR-P2-01' };
  const submission = { studyId, finished: true, selectedId: 'test-1', match: 'verified', answers: { ...blank, q1: 'Yes', q2: 'New to me', q3: 'Yes' } };
  async function call(operation, body, bearer = capability, extraHeaders = {}) {
    const response = await api(new Request(`https://study.example.invalid/api/p2/${operation}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json', ...extraHeaders },
      body: body ? JSON.stringify(body) : undefined,
    }), operation);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    return { status: response.status, body: await response.json() };
  }
  return { start, submission, studyId, call };
}

test('every eligible answer path gets a code-only link after save and can reopen it', async () => {
  const variants = [
    {},
    { selectedId: null, match: 'missing', answers: { ...blank, q1: 'Yes' } },
    { selectedId: null, match: 'na', answers: { ...blank, q1: 'No' } },
    { selectedId: null, match: 'na', answers: { ...blank, q1: 'Unsure' } },
    { selectedId: null, match: 'na', answers: blank },
  ];
  for (const variant of variants) {
    const { start, submission, studyId, call } = fixture();
    const formUrl = template.replace('STUDY_CODE', encodeURIComponent(studyId));
    assert.equal((await call('config')).body.formUrl, undefined);
    assert.equal((await call('handoff', { studyId })).status, 404);
    assert.equal((await call('start', start)).status, 201);
    assert.equal((await call('handoff', { studyId })).status, 409);
    const submitted = await call('submit', { ...submission, ...variant });
    assert.deepEqual(submitted, { status: 200, body: { studyId, formUrl, saved: true } });
    assert.deepEqual(await call('handoff', { studyId }), submitted);
    const [row] = (await call('export', null, exportToken)).body;
    assert.equal(row.submitted, true);
    assert.equal(row.finished, true);
    assert.equal(row.answers.q1, (variant.answers ?? submission.answers).q1);
    assert.equal(row.answers.q4, null);
    assert.equal(row.answers.q9, null);
  }
});

test('lost acknowledgements and concurrent retries produce one record with the first start route', async () => {
  const store = createMemoryStudyStore();
  const savedReplace = store.replace;
  let loseAcknowledgement = true;
  store.replace = async (document, state) => {
    const result = await savedReplace(document, state);
    if (loseAcknowledgement && document.state === 'submitted') {
      loseAcknowledgement = false;
      throw new Error('synthetic transport failure after durable write');
    }
    return result;
  };
  const { start, submission, call } = fixture({ store });
  const starts = await Promise.all([call('start', start), call('start', start)]);
  assert.deepEqual(starts.map(({ status }) => status).sort(), [200, 201]);
  assert.equal((await call('start', { ...start, route: 'translation', campaign: 'TR-P2-01' })).status, 200);
  const lost = await call('submit', submission);
  assert.equal(lost.status, 503);
  assert.equal(lost.body.formUrl, undefined);
  const retries = await Promise.all([call('submit', submission), call('submit', submission)]);
  assert.deepEqual(retries.map(({ status }) => status), [200, 200]);
  assert.equal((await call('submit', { ...submission, answers: { ...submission.answers, q3: 'No' } })).status, 409);
  const rows = (await call('export', null, exportToken)).body;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].route, 'direct');
  assert.equal(rows[0].answers.q3, 'Yes');
  assert.deepEqual(Object.keys(rows[0]).sort(), [
    ...Object.keys(start), 'started', 'finished', 'submitted', 'selectedId', 'match', 'answers',
  ].sort());
});

test('withdrawal erases active evidence and prevents start, submit and handoff retries', async () => {
  const { start, submission, studyId, call } = fixture();
  assert.equal((await call('start', start)).status, 201);
  assert.equal((await call('submit', submission)).status, 200);
  assert.equal((await call('withdraw', { studyId })).status, 200);
  assert.equal((await call('withdraw', { studyId })).status, 200);
  assert.equal((await call('start', start)).status, 410);
  assert.equal((await call('submit', submission)).status, 410);
  assert.equal((await call('handoff', { studyId })).status, 410);
  assert.deepEqual((await call('export', null, exportToken)).body, []);

  const pending = fixture();
  assert.equal((await pending.call('withdraw', { studyId: pending.studyId })).status, 200);
  assert.equal((await pending.call('start', pending.start)).status, 410);
});

test('ineligible and malformed attempts create no study evidence', async () => {
  const { start, call } = fixture();
  for (const patch of [{ consent: false }, { eligible: false }, { previous: 'Yes' }, { previous: 'Unsure' }]) {
    assert.equal((await call('start', { ...start, ...patch })).status, 403);
  }
  assert.equal((await call('start', { ...start, email: 'reader@example.invalid' })).status, 400);
  assert.equal((await call('start', { ...start, studyId: 'guessable-id' })).status, 400);
  assert.equal((await call('start', { ...start, build: 'older-config' })).status, 409);
  assert.equal((await call('start', start, 'a'.repeat(64), { Origin: 'https://other.example.invalid' })).status, 403);
  assert.deepEqual((await call('export', null, exportToken)).body, []);
});

test('ownership, catalogue membership, exact Part 1 values and private export are enforced', async () => {
  const { start, submission, studyId, call } = fixture();
  const otherCapability = randomBytes(32).toString('hex');
  assert.equal((await call('start', start)).status, 201);
  assert.equal((await call('start', start, otherCapability)).status, 404);
  assert.equal((await call('submit', submission, otherCapability)).status, 404);
  assert.equal((await call('withdraw', { studyId }, otherCapability)).status, 404);
  assert.equal((await call('export')).status, 403);
  assert.equal((await call('submit', { ...submission, selectedId: 'forged-title' })).status, 400);
  assert.equal((await call('submit', { ...submission, answers: { ...submission.answers, q4: 'Much better' } })).status, 400);
  assert.equal((await call('submit', { ...submission, answers: { ...submission.answers, q2: 'altered choice' } })).status, 400);
  assert.equal((await call('submit', { ...submission, answers: { ...submission.answers, q1: 'No' } })).status, 400);
  assert.equal((await call('submit', { ...submission, selectedId: null, match: 'missing' })).status, 400);
  const [row] = (await call('export', null, exportToken)).body;
  assert.equal(row.answers, null);
  assert.equal(row.finished, false);
});

test('missing and unsafe templates leave accepted Part 1 available for later handoff', async () => {
  const invalidTemplates = [
    '',
    template.replace('docs.google.com', 'attacker.example.invalid'),
    template.replace('/viewform', '/edit'),
    template.replace('https:', 'http:'),
    `${template}&entry.456=OtherValue`,
    `${template}&entry.456=STUDY_CODE`,
    `${template}#private`,
  ];
  for (const formTemplate of invalidTemplates) {
    const { start, submission, studyId, call } = fixture({ formTemplate });
    assert.equal((await call('start', start)).status, 201);
    const expected = { status: 200, body: { studyId, saved: true, formUrl: null,
      formReason: formTemplate ? 'invalid-template' : 'missing-template' } };
    assert.deepEqual(await call('submit', submission), expected);
    assert.deepEqual(await call('handoff', { studyId }), expected);
    const [row] = (await call('export', null, exportToken)).body;
    assert.equal(row.answers.q1, 'Yes');
  }
});

test('independent direct sessions keep their own prefilled code through reopen', async () => {
  const store = createMemoryStudyStore();
  const visits = [fixture({ store }), fixture({ store })];
  assert.ok(visits[0].studyId !== visits[1].studyId);
  for (const { start, submission, studyId, call } of visits) {
    await call('start', start);
    const saved = await call('submit', submission);
    const reopened = await call('handoff', { studyId });
    for (const { body } of [saved, reopened]) {
      assert.ok(body.saved && body.studyId === studyId);
      assert.ok(new URL(body.formUrl).searchParams.get('entry.123') === studyId);
    }
  }
  const rows = (await visits[0].call('export', null, exportToken)).body;
  assert.equal(rows.length, 2);
  assert.ok(visits.every(visit => rows.some(row => row.studyId === visit.studyId && row.submitted)));
});

test('handoff can use fixed configuration without retaining a copy of the answers client-side', async () => {
  const store = createMemoryStudyStore();
  const earlier = fixture({ store, formTemplate: '' });
  const { start, submission, studyId } = earlier;
  const credential = randomBytes(32).toString('hex');
  await earlier.call('start', start, credential);
  await earlier.call('submit', submission, credential);
  const configured = fixture({ store });
  const reopened = await configured.call('handoff', { studyId }, credential);
  assert.equal(reopened.status, 200);
  assert.equal(reopened.body.formUrl, template.replace('STUDY_CODE', studyId));
});

test('the research endpoint refuses an expired study or a synthetic catalogue marked live', async () => {
  const expired = fixture({ retentionDate: '2000-01-01' });
  assert.equal((await expired.call('config')).body.available, false);
  assert.equal((await expired.call('start', expired.start)).status, 503);
  const live = fixture({ mode: 'live' });
  assert.equal((await live.call('config')).body.available, false);
  assert.equal((await live.call('start', live.start)).status, 503);
});

test('the Ngan catalogue works in a local rehearsal and stays out of hosted study modes', async () => {
  const catalogue = { catalogueVersion: 'NGAN-LOCAL-f6fd4b0de53d', novels: [{ id: 'test-1' }] };
  const local = fixture({ catalogue, localRehearsal: true });
  assert.equal((await local.call('config')).body.available, true);
  assert.equal((await local.call('start', { ...local.start, catalogueVersion: catalogue.catalogueVersion })).status, 201);
  assert.equal((await local.call('submit', local.submission)).status, 200);
  assert.equal((await fixture({ catalogue }).call('config')).body.available, false);
  assert.equal((await fixture({ catalogue, localRehearsal: true, mode: 'live' }).call('config')).body.available, false);
});

test('new visits require the current consent and an existing visit keeps its original scope', async () => {
  const store = createMemoryStudyStore();
  const { start, studyId, call } = fixture({ store });
  const legacy = { ...start };
  delete legacy.consentVersion;
  assert.equal((await call('config')).body.consentVersion, consentVersion);
  assert.equal((await call('start', legacy)).body.reason, 'consent-required');
  assert.equal((await call('start', { ...start, consentVersion: 'outdated' })).status, 409);
  assert.deepEqual((await call('export', null, exportToken)).body, []);

  const digest = (value) => createHash('sha256').update(value).digest('hex');
  const originalCapability = randomBytes(32).toString('hex');
  await store.create({
    _id: digest(studyId), capabilityHash: digest(originalCapability),
    start: legacy, state: 'started', expiresAt: new Date('2099-12-31'),
  });
  assert.equal((await call('start', legacy, originalCapability)).status, 200);
  assert.equal((await call('start', start, originalCapability)).status, 409);
  const [row] = (await call('export', null, exportToken)).body;
  assert.equal(Object.hasOwn(row, 'consentVersion'), false);
});

test('only the operator can confirm a withdrawal authorized by the original visit', async () => {
  const { start, submission, studyId, call } = fixture();
  const code = { studyId };
  const check = () => call('withdrawal-status', code, exportToken);
  assert.equal((await call('withdrawal-status', code)).status, 403);
  assert.deepEqual((await check()).body, { verified: false });
  assert.equal((await call('start', start)).status, 201);
  assert.equal((await call('submit', submission)).status, 200);
  assert.equal((await call('withdraw', code, randomBytes(32).toString('hex'))).status, 404);
  assert.deepEqual((await check()).body, { verified: false });
  assert.equal((await call('withdraw', code)).status, 200);
  assert.deepEqual((await check()).body, { verified: true });
  assert.equal((await call('start', start)).status, 410);
  assert.equal((await call('submit', submission)).status, 410);
  assert.equal((await call('handoff', code)).status, 410);
  assert.deepEqual((await call('export', null, exportToken)).body, []);

  const pending = fixture();
  const pendingCode = { studyId: pending.studyId };
  assert.equal((await pending.call('withdraw', pendingCode)).status, 200);
  assert.deepEqual((await pending.call('withdrawal-status', pendingCode, exportToken)).body, { verified: false });
});

test('live study availability follows the approved contact, retention date and team access review', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-18T20:00:00Z') });
  const config = {
    mode: 'live', catalogue: { catalogueVersion: 'P2-CLEARED', novels: [{ id: 'test-1' }] },
    retentionDate: consentRetentionDate, studyContact: consentContact,
  };
  assert.equal((await fixture(config).call('config')).body.available, false);
  const ready = { ...config, teamReviewVerified: true };
  assert.equal((await fixture(ready).call('config')).body.available, true);
  assert.equal((await fixture({ ...ready, studyContact: 'other@example.invalid' }).call('config')).body.available, false);
  assert.equal((await fixture({ ...ready, retentionDate: '2027-01-07' }).call('config')).body.available, false);
  assert.equal((await fixture({ ...ready, exportToken: null }).call('config')).body.available, false);
  const store = createMemoryStudyStore();
  const { start, studyId, call } = fixture({ ...ready, store });
  const compatibleStart = { ...start, catalogueVersion: config.catalogue.catalogueVersion };
  assert.equal((await call('start', compatibleStart)).status, 201);
  const recordKey = createHash('sha256').update(studyId).digest('hex');
  const previous = await store.get(recordKey);
  await store.replace({ ...previous, expiresAt: new Date('2027-01-07') }, previous.state);
  t.mock.timers.setTime(new Date('2026-12-31T00:00:00Z').getTime());
  assert.equal((await fixture(ready).call('config')).body.available, false);
  assert.equal((await call('start', compatibleStart)).status, 410);
  assert.deepEqual((await call('export', null, exportToken)).body, []);
});
