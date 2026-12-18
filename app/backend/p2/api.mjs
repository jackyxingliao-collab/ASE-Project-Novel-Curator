import { createHash, timingSafeEqual } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import questions from '../../study/questions.json' with { type: 'json' };
import { consentContact, consentRetentionDate, consentVersion } from '../../study/consent.mjs';

export const hybridQuestionVersion = 'P2-HYBRID-1';

const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const capabilityPattern = /^[a-f0-9]{64}$/;
const startKeys = ['studyId', 'consent', 'eligible', 'previous', 'route', 'campaign', 'build', 'catalogueVersion', 'questionVersion'];
const currentStartKeys = [...startKeys, 'consentVersion'];
const submissionKeys = ['studyId', 'finished', 'selectedId', 'match', 'answers'];
const versionKeys = ['build', 'catalogueVersion', 'questionVersion'];
const maxBodyBytes = 8192;

function digest(value) {
  return createHash('sha256').update(value, 'utf8').digest();
}

function token(request) {
  return request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
}

function hasKeys(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length
    && keys.every((key) => Object.hasOwn(value, key));
}

function response(status, body, headers = {}) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
  });
}

function failure(status, error) {
  return response(status, { error });
}

async function readJson(request) {
  if (request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
    return null;
  }
  if (!request.body || Number(request.headers.get('content-length')) > maxBodyBytes) return null;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const reader = request.body.getReader();
  let text = '';
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function validVersion(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 128 && value === value.trim();
}

function validStart(body) {
  const validShape = hasKeys(body, startKeys) || (hasKeys(body, currentStartKeys) && validVersion(body.consentVersion));
  return validShape && versionKeys.every((key) => validVersion(body[key]))
    && typeof body.route === 'string' && body.route.length <= 40
    && typeof body.campaign === 'string' && body.campaign.length <= 40;
}

function normalizeRoute({ route, campaign }) {
  if (campaign.length === 8 && ((route === 'direct' && /^DR-P2-\d{2}$/.test(campaign))
    || (route === 'translation' && /^TR-P2-\d{2}$/.test(campaign)))) return { route, campaign };
  return { route: 'unknown', campaign: 'UN-P2' };
}

function validSubmission(body) {
  if (!hasKeys(body, submissionKeys) || body.finished !== true || !hasKeys(body.answers, Object.keys(questions))) return false;
  const { selectedId, answers, match } = body;
  const validAnswers = Object.entries(answers).every(([key, answer]) => {
    return answer === null || (['q1', 'q2', 'q3'].includes(key) && questions[key].choices.includes(answer));
  });
  if (!validAnswers) return false;
  if (selectedId === null) {
    return answers.q2 === null && answers.q3 === null && match === (answers.q1 === 'Yes' ? 'missing' : 'na');
  }
  return typeof selectedId === 'string' && selectedId.length > 0 && selectedId.length <= 256
    && answers.q1 === 'Yes' && (match === 'verified' || match === 'mismatch');
}

function validFormTemplate(template) {
  if (typeof template !== 'string' || !template.startsWith('https://docs.google.com/forms/')
    || /\s/.test(template) || template.split('STUDY_CODE').length !== 2) return false;

  const url = URL.parse(template);
  if (!url || url.origin !== 'https://docs.google.com' || url.username || url.password || url.hash
    || !/^\/forms\/d\/(?:e\/)?[\w-]+\/viewform$/.test(url.pathname)) return false;

  const parameters = [...url.searchParams];
  const codeFields = parameters.filter(([key, value]) => /^entry\.\d+$/.test(key) && value === 'STUDY_CODE');
  const sourceFields = parameters.filter(([key, value]) => key === 'usp' && ['pp_url', 'sf_link'].includes(value));
  return codeFields.length === 1 && sourceFields.length <= 1 && parameters.length === codeFields.length + sourceFields.length;
}

function exportRow({ start, submission }) {
  return {
    ...start,
    started: true,
    finished: Boolean(submission),
    submitted: Boolean(submission),
    selectedId: submission?.selectedId ?? null,
    match: submission?.match ?? 'na',
    answers: submission?.answers ?? null,
  };
}

function getDeletionDate(retentionDate) {
  if (typeof retentionDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(retentionDate)) return null;
  const date = new Date(`${retentionDate}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== retentionDate) return null;
  return date;
}

export function createStudyApi({
  store, catalogue, build, formTemplate, questionVersion = hybridQuestionVersion,
  retentionDate, studyContact, exportToken, mode = 'synthetic', localRehearsal = false, teamReviewVerified = false,
}) {
  const catalogueVersion = catalogue?.catalogueVersion ?? null;
  const novelIds = new Set(catalogue?.novels?.map((novel) => novel.id));
  const versions = { build, catalogueVersion, questionVersion };
  const formConfigured = validFormTemplate(formTemplate);
  const configuredDeletionDate = getDeletionDate(retentionDate);
  const liveDeletionDate = mode === 'live' ? getDeletionDate(consentRetentionDate) : null;
  const deletionDate = liveDeletionDate && (!configuredDeletionDate || liveDeletionDate < configuredDeletionDate)
    ? liveDeletionDate : configuredDeletionDate;
  const exportHash = exportToken ? digest(exportToken) : null;
  const syntheticCatalogue = /^SYNTHETIC(?:-|$)/i.test(catalogueVersion ?? '');
  const localCatalogue = (catalogueVersion ?? '').startsWith('NGAN-LOCAL-');
  const matchingCatalogue = (mode === 'synthetic' && (syntheticCatalogue || localRehearsal && localCatalogue))
    || (mode === 'live' && !syntheticCatalogue && !localCatalogue);
  const liveConsentReady = mode !== 'live' || (
    teamReviewVerified && retentionDate === consentRetentionDate && studyContact === consentContact && exportHash
  );

  function available() {
    return Boolean(store && matchingCatalogue && liveConsentReady && novelIds.size && validVersion(catalogueVersion) && validVersion(build)
      && questionVersion === hybridQuestionVersion && deletionDate?.getTime() > Date.now() && studyContact?.trim());
  }

  function acknowledgement(studyId) {
    const formUrl = formConfigured ? formTemplate.replace('STUDY_CODE', encodeURIComponent(studyId)) : null;
    return response(200, { saved: true, studyId, formUrl });
  }

  async function startVisit(body, key, capabilityHash) {
    if (!validStart(body)) return failure(400, 'Invalid start details.');
    if (body.consent !== true || body.eligible !== true || body.previous !== 'No') {
      return failure(403, 'This visit is ineligible for the study.');
    }

    let existing = await store.get(key);
    if (!existing) {
      if (!available()) return failure(503, 'Study registration is unavailable.');
      if (body.consentVersion !== consentVersion) {
        return response(409, { reason: 'consent-required', error: 'Review the updated study consent before starting.' });
      }
      if (versionKeys.some((name) => body[name] !== versions[name])) return failure(409, 'Study version changed. Reload the page.');
      const start = { ...body, ...normalizeRoute(body) };
      const inserted = await store.create({ _id: key, capabilityHash, state: 'started', expiresAt: deletionDate, start });
      if (inserted) return response(201, { started: true, studyId: body.studyId });
      existing = await store.get(key);
      if (!existing) return failure(503, 'The previous start is still being confirmed. Retry the same visit.');
    }

    if (!sameCapability(existing, capabilityHash)) return failure(404, 'Visit not found.');
    if (removed(existing)) return failure(410, 'This visit is no longer available.');
    if (body.consentVersion !== existing.start.consentVersion || versionKeys.some((name) => body[name] !== existing.start[name])) {
      return failure(409, 'Start details changed.');
    }
    return response(200, { started: true, studyId: body.studyId });
  }

  function sameCapability(document, capabilityHash) {
    return document && timingSafeEqual(Buffer.from(document.capabilityHash, 'hex'), Buffer.from(capabilityHash, 'hex'));
  }

  function removed(document) {
    const now = Date.now();
    return document.state === 'withdrawn' || document.expiresAt.getTime() <= now
      || (liveDeletionDate?.getTime() ?? Infinity) <= now;
  }

  async function withdrawVisit(document, key, capabilityHash) {
    const tombstone = (existing) => ({
      _id: key, capabilityHash, state: 'withdrawn', verifiedWithdrawal: Boolean(existing),
      expiresAt: existing?.expiresAt && (!deletionDate || existing.expiresAt < deletionDate)
        ? existing.expiresAt : deletionDate,
    });
    if (!document) {
      if (!(deletionDate?.getTime() > Date.now())) return failure(410, 'This study visit is no longer available.');
      if (await store.create(tombstone(null))) return response(200, { withdrawn: true });
      document = await store.get(key);
    }
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (!document) return failure(503, 'The previous update is still being confirmed. Retry withdrawal.');
      if (!sameCapability(document, capabilityHash)) return failure(404, 'Visit not found.');
      if (document.state === 'withdrawn' || await store.replace(tombstone(document), document.state)) {
        return response(200, { withdrawn: true });
      }
      document = await store.get(key);
      if (!document && deletionDate?.getTime() > Date.now() && await store.create(tombstone(null))) {
        return response(200, { withdrawn: true });
      }
    }
    return failure(503, 'The previous update is still being confirmed. Retry withdrawal.');
  }

  async function submitVisit(body, document, capabilityHash) {
    if (document.state === 'started') {
      if (body.selectedId !== null && (document.start.catalogueVersion !== catalogueVersion || !novelIds.has(body.selectedId))) {
        return failure(400, 'Selected novel is unavailable in the study catalogue.');
      }
      const submitted = { ...document, state: 'submitted', submission: body };
      if (await store.replace(submitted, 'started')) return acknowledgement(body.studyId);
      document = await store.get(document._id);
      if (!sameCapability(document, capabilityHash)) return failure(404, 'Visit not found.');
      if (removed(document)) return failure(410, 'This visit is no longer available.');
      if (document.state === 'started') return failure(503, 'Part 1 is still being confirmed. Retry the same answers.');
    }
    return isDeepStrictEqual(document.submission, body) ? acknowledgement(body.studyId) : failure(409, 'Part 1 was already saved.');
  }

  return async function handleStudyRequest(request, operation) {
    const expectedMethod = ['config', 'export'].includes(operation) ? 'GET' : 'POST';
    if (!['config', 'start', 'submit', 'handoff', 'withdraw', 'withdrawal-status', 'export'].includes(operation)) {
      return failure(404, 'Endpoint not found.');
    }
    if (request.method !== expectedMethod) return response(405, { error: 'Method not allowed.' }, { Allow: expectedMethod });
    if (operation === 'config') {
      return response(200, { ...versions, consentVersion, retentionDate, studyContact, mode, available: available() });
    }

    const credential = token(request);
    try {
      const operatorRequest = operation === 'export' || operation === 'withdrawal-status';
      if (operatorRequest && (!exportHash || !credential || !timingSafeEqual(digest(credential), exportHash))) {
        return failure(403, 'Access denied.');
      }
      if (operation === 'export') {
        if (!store) return failure(503, 'Study storage is unavailable.');
        return response(200, (await store.list()).filter((document) => !removed(document)).map(exportRow));
      }
      const origin = request.headers.get('origin');
      if (origin && origin !== new URL(request.url).origin) return failure(403, 'Use the study site to continue.');
      if (!operatorRequest && (!credential || !capabilityPattern.test(credential))) return failure(401, 'Visit authorization required.');
      const body = await readJson(request);
      if (typeof body?.studyId !== 'string' || body.studyId.length !== 36 || !uuidPattern.test(body.studyId)) {
        return failure(400, 'Invalid study ID.');
      }
      body.studyId = body.studyId.toLowerCase();
      if (operation === 'submit' && !validSubmission(body)) return failure(400, 'Invalid Part 1 answers.');
      if (['handoff', 'withdraw', 'withdrawal-status'].includes(operation) && !hasKeys(body, ['studyId'])) {
        return failure(400, 'Invalid request.');
      }
      if (!store) return failure(503, 'Study storage is unavailable.');

      const key = digest(body.studyId).toString('hex');
      if (operation === 'withdrawal-status') {
        const document = await store.get(key);
        return response(200, {
          verified: document?.state === 'withdrawn' && document.verifiedWithdrawal === true
            && (document.expiresAt?.getTime() ?? 0) > Date.now(),
        });
      }
      const capabilityHash = digest(credential).toString('hex');
      if (operation === 'start') return await startVisit(body, key, capabilityHash);
      const document = await store.get(key);
      if (operation === 'withdraw') return await withdrawVisit(document, key, capabilityHash);
      if (!sameCapability(document, capabilityHash)) return failure(404, 'Visit not found.');
      if (removed(document)) return failure(410, 'This visit is no longer available.');
      if (operation === 'handoff') {
        return document.state === 'submitted' ? acknowledgement(body.studyId) : failure(409, 'Save Part 1 first.');
      }
      return await submitVisit(body, document, capabilityHash);
    } catch {
      return failure(503, 'Study storage is temporarily unavailable. Retry the same action.');
    }
  };
}
