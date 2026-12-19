import { validFormUrl } from './study/form-url.mjs';
import { finish, picker, select } from './study/client.mjs';
import { consentContact, consentCopy, consentVersion } from './study/consent.mjs';
import { reconcileVisitOnUndo } from './discovery.mjs';

const visitKey = 'nc.study.P2-HYBRID-1';
const invitationKey = `${visitKey}.invitation.${consentVersion}`;
const version = 'P2-HYBRID-1';
const keys = ['q1', 'q2', 'q3'];

function create(tag, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function button(text, action, className = '') {
  const node = create('button', text);
  node.type = 'button';
  if (className) node.className = className;
  node.addEventListener('click', action);
  return node;
}

function choose(prompt, choices, current, onChange) {
  const label = create('label', prompt);
  const input = document.createElement('select');
  for (const [value, text] of choices) input.add(new Option(text, value));
  input.value = current ?? '';
  input.addEventListener('change', () => onChange(input.value || null));
  label.append(input);
  return label;
}

async function api(action, body, capability) {
  const options = { cache: 'no-store', signal: AbortSignal.timeout(14000) };
  if (body) {
    options.method = 'POST';
    options.headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + capability };
    options.body = JSON.stringify(body);
  }
  const response = await fetch('/api/p2/' + action, options);
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || 'The study request failed.');
    error.status = response.status;
    error.reason = data.reason;
    throw error;
  }
  return data;
}

function readVisit() {
  return JSON.parse(localStorage.getItem(visitKey));
}

function saveVisit(visit) {
  localStorage.setItem(visitKey, JSON.stringify(visit));
}

let fallbackLock = Promise.resolve();
function lockVisit(work) {
  if (navigator.locks) return navigator.locks.request(visitKey, work);
  const runNext = fallbackLock.then(work, work);
  fallbackLock = runNext.catch(() => {});
  return runNext;
}

function newDraft() {
  return {
    selectedId: null,
    answers: Object.fromEntries(Array.from({ length: 9 }, (_, i) => ['q' + (i + 1), null]))
  };
}

function createVisit(metadata, baseline, pending) {
  const params = new URLSearchParams(window.location.search);
  const studyId = pending?.studyId ?? crypto.randomUUID();
  const capability = pending?.capability ?? Array.from(crypto.getRandomValues(new Uint8Array(32)),
    (byte) => byte.toString(16).padStart(2, '0')).join('');
  return {
    studyId, capability, baseline, added: [], draft: newDraft(), phase: 'starting',
    contact: metadata.studyContact,
    start: {
      studyId, consent: true, eligible: true, previous: 'No',
      route: pending?.start.route ?? (params.get('route') || 'unknown').slice(0, 40),
      campaign: pending?.start.campaign ?? (params.get('campaign') || 'UN-P2').slice(0, 40),
      build: metadata.build, catalogueVersion: metadata.catalogueVersion,
      questionVersion: metadata.questionVersion, consentVersion: metadata.consentVersion
    }
  };
}

export function installStudy({ getShortlist, getNovel, getCatalogueVersion }) {
  const dialog = document.querySelector('#study-dialog');
  const panel = document.querySelector('#study-panel');
  const status = document.querySelector('#study-status');
  const open = document.querySelector('#study-open');
  let questions;
  let busy = false;
  let viewVersion = 0;
  let activeShortlistToken = null;

  function product() {
    return { shortlist: getShortlist() };
  }

  function message(text) {
    status.textContent = text;
  }

  async function run(work) {
    if (busy) return;
    const version = viewVersion;
    busy = true;
    dialog.setAttribute('aria-busy', 'true');
    panel.inert = true;
    message('Working…');
    try {
      await lockVisit(() => version === viewVersion && dialog.open ? work() : undefined);
    } catch (error) {
      if (version !== viewVersion || !dialog.open) return;
      if (error.status === 410) {
        const visit = readVisit();
        if (visit) saveVisit({ studyId: visit.studyId, phase: 'closed', contact: visit.contact });
        renderSaved(readVisit());
        message('This study visit is closed.');
      } else {
        message(error.status ? error.message : 'Unable to complete this action. Check your connection and browser storage, then retry.');
      }
    } finally {
      busy = false;
      panel.inert = false;
      dialog.removeAttribute('aria-busy');
      if (dialog.open && version !== viewVersion) void run(() => resume(readVisit()));
    }
  }

  function consentActions(label, join) {
    const actions = create('div');
    actions.className = 'consent-actions';
    actions.append(button(label, join), button('Browse without participating', () => dialog.close()));
    return actions;
  }

  function canJoin(metadata) {
    return metadata.available && metadata.questionVersion === version && metadata.consentVersion === consentVersion
      && metadata.catalogueVersion === getCatalogueVersion();
  }

  function showConsent(metadata, pending = null) {
    const copy = create('div');
    copy.className = 'study-consent-copy';
    copy.tabIndex = 0;
    copy.setAttribute('role', 'region');
    copy.setAttribute('aria-label', 'Study consent');
    if (metadata.mode === 'synthetic') {
      const notice = create('p', 'Synthetic rehearsal. The notice below is a preview for team review.');
      notice.className = 'study-notice';
      copy.append(notice);
    }
    copy.append(...consentCopy.map((text) => create('p', text)));
    panel.replaceChildren(copy,
      consentActions('Join the study', () => renderEligibility(metadata, pending)));
    message('');
    try {
      sessionStorage.setItem(invitationKey, 'shown');
    } catch {
      // The manual study panel is still usable without session storage.
    }
  }

  async function renderConsent(pending = null) {
    panel.replaceChildren();
    const metadata = await api('config');
    if (!canJoin(metadata)) {
      message('The study is currently unavailable. You can still browse and shortlist novels.');
      return;
    }
    showConsent(metadata, pending);
  }

  function shouldOfferConsent() {
    return !busy && !dialog.open && !readVisit() && !sessionStorage.getItem(invitationKey);
  }

  async function offerConsent() {
    try {
      if (!shouldOfferConsent()) return;
      const metadata = await api('config');
      if (!canJoin(metadata) || !shouldOfferConsent()) return;
      showConsent(metadata);
      dialog.showModal();
    } catch {
      // Guest browsing stays available when the study API or browser storage fails.
    }
  }

  function renderEligibility(metadata, pending) {
    let regularlyReads;
    let prior;
    const controls = [
      choose('Do you regularly read translated web novels for enjoyment?', [['', 'Choose an answer'], ['Yes', 'Yes'], ['No', 'No']], null, (value) => { regularlyReads = value; }),
      choose('Have you already submitted feedback for this version of Novel Curator?', [['', 'Choose an answer'], ['Yes', 'Yes'], ['No', 'No'], ['Unsure', 'Unsure']], null, (value) => { prior = value; })
    ];
    const accept = () => {
      if (!regularlyReads || !prior) {
        message('Answer both eligibility questions to continue.');
        return;
      }
      if (regularlyReads !== 'Yes' || prior !== 'No') {
        message('You can continue browsing. This visit is ineligible for the study.');
        return;
      }
      void run(async () => {
        const existing = readVisit();
        const reviewPending = existing?.phase === 'starting' && existing.studyId === pending?.studyId;
        if (existing && !reviewPending) {
          await resume(existing);
          return;
        }
        const visit = createVisit(metadata, product().shortlist, reviewPending ? existing : null);
        saveVisit(visit);
        renderPending(visit);
        await start(visit);
      });
    };
    panel.replaceChildren(create('h3', 'Study eligibility'), ...controls, consentActions('Start study', accept));
    dialog.scrollTop = 0;
    controls[0].querySelector('select').focus({ preventScroll: true });
    message('');
  }

  async function start(visit) {
    let response;
    try {
      response = await api('start', visit.start, visit.capability);
    } catch (error) {
      if (error.reason === 'consent-required') return renderConsent(visit);
      throw error;
    }
    if (response.started !== true || response.studyId !== visit.studyId) throw new Error('Invalid start acknowledgement');
    saveVisit({ ...visit, phase: 'active' });
    dialog.close();
    message('');
  }

  function changeDraft(update) {
    try {
      const visit = readVisit();
      if (visit?.phase !== 'active') return;
      const changed = { ...visit, draft: update(visit.draft) };
      saveVisit(changed);
      const focused = document.activeElement.dataset.question;
      renderPartOne(changed);
      if (focused) panel.querySelector('[data-question="' + focused + '"]')?.focus();
    } catch {
      message('Your answer could not be saved in this browser. Please try again.');
    }
  }

  function renderPartOne(visit) {
    const draft = visit.draft;
    const candidates = picker(product(), visit).filter((id) => getNovel(id));
    const selected = candidates.includes(draft.selectedId) ? getNovel(draft.selectedId) : null;
    const question = (key, title = '') => {
      const { prompt, choices } = questions[key];
      const field = choose(prompt.replace('[title]', () => title),
        [['', 'Skip this question'], ...choices.map((value) => [value, value])], draft.answers[key],
        (value) => changeDraft((current) => {
          const next = key === 'q1' && value !== 'Yes' ? select(current, null) : current;
          return { ...next, answers: { ...next.answers, [key]: value } };
        }));
      field.querySelector('select').dataset.question = key;
      return field;
    };

    panel.replaceChildren(create('h3', 'Part 1 of 2'), question('q1'));
    if (draft.answers.q1 === 'Yes') {
      const field = choose('Which novel did you shortlist this visit?',
        [['', 'I can’t identify it.'], ...candidates.map((id) => [id, getNovel(id).title])],
        selected?.id, (id) => changeDraft((current) => select(current, id)));
      field.querySelector('select').dataset.question = 'title';
      panel.append(field);
      if (selected) panel.append(...keys.slice(1).map((key) => question(key, selected.title)));
      if (draft.selectedId && !selected) {
        panel.append(create('p', 'The selected novel is no longer in your shortlist for this visit. Choose another novel or continue without a verified title.'));
      }
    }
    panel.append(button('Save part 1 and continue', () => void run(savePartOne), 'study-btn-primary'),
      button('Withdraw study data', () => void run(askToWithdraw), 'study-btn-danger'));
    message('');
  }

  async function savePartOne() {
    const visit = readVisit();
    if (visit?.phase !== 'active') return resume(visit);
    const members = product();
    const { draft } = visit;
    const selectedId = draft.selectedId;
    const titleMissing = selectedId && (!getNovel(selectedId) || visit.start.catalogueVersion !== getCatalogueVersion());
    const stale = selectedId && !picker(members, visit).includes(selectedId);
    const checkedDraft = titleMissing
      ? select(draft, null)
      : stale ? { ...draft, answers: { ...draft.answers, q2: null, q3: null } } : draft;
    const submission = finish(members, visit, checkedDraft);
    const pending = { ...visit, phase: 'saving', submission };
    saveVisit(pending);
    renderPending(pending);
    await submit(pending);
  }

  function acknowledge(visit, response) {
    if (response.saved !== true || response.studyId !== visit.studyId) throw new Error('Invalid save acknowledgement');

    const saved = { studyId: visit.studyId, capability: visit.capability, phase: 'saved', contact: visit.contact };
    saveVisit(saved);
    const url = validFormUrl(response.formUrl, visit.studyId) ? response.formUrl : null;
    renderSaved(saved, url ? 'ready' : 'unavailable', url);
  }

  async function submit(visit) {
    const version = viewVersion;
    let response;
    try {
      response = await api('submit', visit.submission, visit.capability);
    } catch (error) {
      if (version !== viewVersion || !dialog.open) return;
      if (error.status === 409) return reopen(visit);
      throw error;
    }
    if (dialog.open && version === viewVersion) acknowledge(visit, response);
  }

  async function reopen(visit) {
    const version = viewVersion;
    if (visit.phase === 'saved') renderSaved(visit, 'loading');
    else message('Checking whether Part 1 was saved…');
    try {
      const response = await api('handoff', { studyId: visit.studyId }, visit.capability);
      if (dialog.open && version === viewVersion) acknowledge(visit, response);
    } catch (error) {
      if (!dialog.open || version !== viewVersion) return;
      if (error.status === 410 || visit.phase !== 'saved') throw error;
      renderSaved(visit, 'error');
    }
  }

  function renderSaved(visit, state, formUrl = null) {
    if (visit.phase === 'withdrawn' || visit.phase === 'closed') {
      const withdrawn = visit.phase === 'withdrawn';
      panel.replaceChildren(create('p', withdrawn ? 'Your app study record was withdrawn.' : 'This study visit is closed.'),
        create('p', 'Study code: ' + visit.studyId),
        create('p', 'Contact ' + consentContact + ' with this study code to request removal from Google Forms, the review sheet and study exports. The study team will verify the request before removing linked data.'));
      return;
    }

    const code = create('code', visit.studyId);
    const codeLine = create('p', 'Study code: ');
    codeLine.append(code);
    panel.replaceChildren(create('h3', 'Part 1 saved'), codeLine);
    if (state === 'ready') {
      panel.append(create('p', 'Continue to Google Forms for Part 2. Keep the prefilled study code unchanged and the link private. Leave names and contact details out of comments.'));
      const link = create('a', 'Open Google Forms');
      link.href = formUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.referrerPolicy = 'no-referrer';
      link.className = 'study-link';
      panel.append(link);
    } else {
      const descriptions = {
        loading: 'Checking the Part 2 link…',
        error: 'Unable to check the Part 2 link. Check your connection and try again.',
        unavailable: 'The Part 2 link is not configured correctly. You can check again later.'
      };
      panel.append(create('p', descriptions[state]));
    }
    panel.append(button('Check form link again', () => void run(() => resume(readVisit())), 'study-btn-secondary'),
      button('Withdraw study data', () => void run(askToWithdraw), 'study-btn-danger'));
    message('');
  }

  async function askToWithdraw() {
    const visit = readVisit();
    if (!visit?.capability) return resume(visit);
    if (!window.confirm('Withdraw your app study record? To request removal of linked data, contact the study team with your study code after this step.')) {
      message('');
      return;
    }
    const pending = { studyId: visit.studyId, capability: visit.capability, phase: 'withdrawing', contact: visit.contact };
    saveVisit(pending);
    renderPending(pending);
    await withdraw(pending);
  }

  async function withdraw(visit) {
    const response = await api('withdraw', { studyId: visit.studyId }, visit.capability);
    if (response.withdrawn !== true) throw new Error('Invalid withdrawal acknowledgement');
    const closed = { studyId: visit.studyId, phase: 'withdrawn', contact: visit.contact };
    saveVisit(closed);
    renderSaved(closed);
    message('');
  }

  function renderPending(visit) {
    const action = {
      starting: ['Retry study start', start],
      saving: ['Retry saving Part 1', submit],
      withdrawing: ['Retry withdrawal', withdraw]
    }[visit.phase];
    const retry = () => void run(() => {
      const latest = readVisit();
      return latest?.phase === visit.phase ? action[1](latest) : resume(latest);
    });
    panel.replaceChildren(button(action[0], retry, 'study-btn-primary'));
    if (visit.phase !== 'withdrawing') panel.append(button('Withdraw study data', () => void run(askToWithdraw), 'study-btn-danger'));
  }

  async function resume(visit) {
    if (!visit) return renderConsent();
    if (visit.phase === 'active') {
      if (!questions) {
        const response = await fetch('./study/questions.json');
        if (!response.ok) throw new Error('Questionnaire unavailable');
        questions = await response.json();
      }
      return renderPartOne(visit);
    }
    if (visit.phase === 'saved') return reopen(visit);
    if (visit.phase === 'withdrawn' || visit.phase === 'closed') return renderSaved(visit);

    renderPending(visit);
    message(visit.phase === 'withdrawing' ? 'Withdrawal is pending.' : 'A study request is awaiting confirmation.');
  }

  open.addEventListener('click', () => {
    dialog.showModal();
    void run(() => resume(readVisit()));
  });
  dialog.querySelector('#study-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    viewVersion++;
    panel.replaceChildren();
    if (dialog.open && !busy) void run(() => resume(readVisit()));
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== visitKey && event.key !== null) return;
    activeShortlistToken = null;
    viewVersion++;
    panel.replaceChildren();
    if (dialog.open && !busy) void run(() => resume(readVisit()));
  });

  return {
    offerConsent,
    recordShortlist(id) {
      void lockVisit(() => {
        const visit = readVisit();
        if (visit?.phase === 'active' && !visit.baseline.includes(id) && !visit.added.includes(id)) {
          saveVisit({ ...visit, added: [...visit.added, id] });
          activeShortlistToken = { studyId: visit.studyId, novelId: id };
        } else {
          activeShortlistToken = null;
        }
      }).catch(() => {
        document.querySelector('#product-warning').hidden = false;
      });
    },
    undoShortlist(id) {
      void lockVisit(() => {
        const token = activeShortlistToken;
        activeShortlistToken = null;
        if (!token || token.novelId !== id) return;
        const visit = readVisit();
        if (visit?.phase !== 'active' || visit.studyId !== token.studyId) return;
        const { visit: reconciled, changed } = reconcileVisitOnUndo(visit, id);
        if (changed) {
          saveVisit(reconciled);
          if (dialog.open && !busy && questions) renderPartOne(reconciled);
        }
      }).catch(() => {
        document.querySelector('#product-warning').hidden = false;
      });
    }
  };
}
