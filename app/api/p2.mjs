import { createStudyApi, hybridQuestionVersion } from '../backend/p2/api.mjs';
import catalogue from '../data/catalogue.p2.json' with { type: 'json' };
import { createMongoStudyStore } from '../backend/p2/storage.mjs';

const mode = process.env.P2_STUDY_MODE || 'synthetic';
let store;
try {
  store = createMongoStudyStore({ uri: process.env.MONGODB_URI, mode });
} catch {
  // Guest pages stay usable if research storage is misconfigured.
  store = null;
}

const handle = createStudyApi({
  store,
  catalogue,
  build: process.env.P2_BUILD || process.env.VERCEL_GIT_COMMIT_SHA || null,
  formTemplate: process.env.GOOGLE_FORM_URL_TEMPLATE,
  questionVersion: process.env.QUESTIONNAIRE_VERSION || hybridQuestionVersion,
  retentionDate: process.env.P2_RETENTION_DATE || null,
  studyContact: process.env.P2_STUDY_CONTACT || null,
  exportToken: process.env.P2_EXPORT_TOKEN,
  mode,
  teamReviewVerified: process.env.P2_TEAM_REVIEW_VERIFIED === 'true',
});

export default {
  fetch(request) {
    const url = new URL(request.url);
    const operation = /^\/api\/p2\/([a-z-]+)$/.exec(url.pathname)?.[1] ?? url.searchParams.get('operation');
    return handle(request, operation);
  },
};
