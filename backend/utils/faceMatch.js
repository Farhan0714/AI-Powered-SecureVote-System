const STRICT_DISTANCE_THRESHOLD = 0.50;
const MIN_COSINE_SIMILARITY = 0.88;
const MIN_SIMILARITY_PERCENT = 88.0;

function euclideanDistance(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length !== 128) {
    throw new Error('Invalid face descriptors supplied for comparison. Expected 128-D arrays.');
  }
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

function cosineSimilarity(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function pearsonCorrelation(a, b) {
  const n = a.length;
  let meanA = 0, meanB = 0;
  for (let i = 0; i < n; i++) {
    meanA += a[i];
    meanB += b[i];
  }
  meanA /= n;
  meanB /= n;
  let num = 0, denA = 0, denB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  if (denA === 0 || denB === 0) return 0;
  return num / (Math.sqrt(denA) * Math.sqrt(denB));
}

function isFaceMatch(referenceDescriptor, liveDescriptor) {
  if (!referenceDescriptor || !liveDescriptor) {
    return { isMatch: false, distance: Infinity, similarity: 0, similarityPercent: 0, error: 'Missing descriptors' };
  }

  const distance = euclideanDistance(referenceDescriptor, liveDescriptor);
  const similarity = cosineSimilarity(referenceDescriptor, liveDescriptor);
  const correlation = pearsonCorrelation(referenceDescriptor, liveDescriptor);

  const similarityPercent = Math.max(0, Math.min(100, Number((similarity * 100).toFixed(2))));
  const mismatchPercent = Number((100 - similarityPercent).toFixed(2));

  const isMatch = (
    distance <= STRICT_DISTANCE_THRESHOLD &&
    similarity >= MIN_COSINE_SIMILARITY &&
    correlation >= 0.84 &&
    similarityPercent >= MIN_SIMILARITY_PERCENT
  );

  let mismatchReason = null;
  if (!isMatch) {
    if (distance > STRICT_DISTANCE_THRESHOLD) {
      mismatchReason = `Euclidean distance ${distance.toFixed(3)} exceeds threshold ${STRICT_DISTANCE_THRESHOLD} (different person detected).`;
    } else if (similarityPercent < MIN_SIMILARITY_PERCENT) {
      mismatchReason = `Match accuracy ${similarityPercent}% is below required ${MIN_SIMILARITY_PERCENT}% (${mismatchPercent}% mismatch detected).`;
    } else {
      mismatchReason = `Facial structure correlation ${correlation.toFixed(3)} is below verification threshold 0.84.`;
    }
  }

  return {
    isMatch,
    distance,
    similarity,
    correlation,
    similarityPercent,
    mismatchPercent,
    mismatchReason,
    threshold: STRICT_DISTANCE_THRESHOLD
  };
}

module.exports = {
  euclideanDistance,
  cosineSimilarity,
  pearsonCorrelation,
  isFaceMatch,
  MATCH_THRESHOLD: STRICT_DISTANCE_THRESHOLD,
  MIN_SIMILARITY_PERCENT
};
