// Local synthetic rehearsal only. The hosted entry point always uses MongoDB.
export function createMemoryStudyStore() {
  const documents = new Map();
  return {
    async create(document) {
      if (documents.has(document._id)) return false;
      documents.set(document._id, structuredClone(document));
      return true;
    },
    async get(key) {
      return structuredClone(documents.get(key) ?? null);
    },
    async replace(document, expectedState) {
      const existing = documents.get(document._id);
      if (!existing || existing.state !== expectedState || existing.capabilityHash !== document.capabilityHash) return false;
      documents.set(document._id, structuredClone(document));
      return true;
    },
    async list() {
      return structuredClone([...documents.values()].filter((document) => document.state !== 'withdrawn'));
    },
  };
}
