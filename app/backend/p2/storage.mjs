import { MongoClient, MongoServerError } from 'mongodb';

export function createMongoStudyStore({ uri, mode }) {
  if (!uri || !['synthetic', 'live'].includes(mode)) return null;

  // Reuse this client in each warm Function instance. A majority acknowledgement
  // is required before the API can confirm a save and return the handoff link.
  const client = new MongoClient(uri, {
    maxPoolSize: 8,
    serverSelectionTimeoutMS: 5000,
    readConcern: { level: 'majority' },
    writeConcern: { w: 'majority', journal: true },
  });
  const records = client.db(`novel_curator_p2_${mode}`).collection('visits');
  let retentionIndex;

  function ensureRetentionIndex() {
    retentionIndex ??= records.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((error) => {
      retentionIndex = undefined;
      throw error;
    });
    return retentionIndex;
  }

  return {
    async create(document) {
      await ensureRetentionIndex();
      try {
        await records.insertOne(document);
        return true;
      } catch (error) {
        if (error instanceof MongoServerError && error.code === 11000) return false;
        throw error;
      }
    },
    get(key) {
      return records.findOne({ _id: key });
    },
    async replace(document, expectedState) {
      const result = await records.replaceOne({
        _id: document._id,
        capabilityHash: document.capabilityHash,
        state: expectedState,
      }, document);
      return result.matchedCount === 1;
    },
    list() {
      return records.find({ state: { $in: ['started', 'submitted'] }, expiresAt: { $gt: new Date() } })
        .project({ _id: 0, expiresAt: 1, state: 1, start: 1, submission: 1 }).toArray();
    },
    close() {
      return client.close();
    },
  };
}
