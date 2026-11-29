/** Trusted, immutable repository packages. Registration never implies publication approval. */
export const ARTIFACT_CANDIDATES = Object.freeze([
  Object.freeze({
    id: 'yanmar-6aym-wet-r06', productId: 'yanmar-6aym-wet-r06', artifactId: 'yanmar-6aym-wet-r06',
    versionId: 'r06-review-5d9576f', commit: '5d9576f64e1f3f3aafcc7641a8462f589fbce7d4',
    title: 'Yanmar 6AYM-WET', category: 'Engine',
    sourceUrl: 'https://github.com/ryzgaming/PelautJagoMesin/tree/5d9576f64e1f3f3aafcc7641a8462f589fbce7d4/produksi/yanmar-6aym-wet-r06',
  }),
]);
export const artifactCandidate = (productId, versionId) => ARTIFACT_CANDIDATES.find(c => c.productId === productId && (!versionId || c.versionId === versionId));
