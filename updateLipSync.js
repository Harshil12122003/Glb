export const phonemeToIndex = {
  A: 68,
  B: 62,
  C: 61,
  D: 61,
  E: 64,
  F: 63,
  G: 65,
  H: 67,
  X: 12
};

export function updateLipSync(modelMesh, mouthCues, currentTimeMs) {
  if (!modelMesh || mouthCues.length === 0) return;

  modelMesh.traverse((child) => {
    if (!child.isMesh || !child.morphTargetInfluences) return;

    child.morphTargetInfluences.fill(0);

    for (const cue of mouthCues) {
      const shapeIndex = phonemeToIndex[cue.value];
      if (shapeIndex === undefined) continue;

      const start = cue.start * 1000;
      const end = cue.end * 1000;

      if (currentTimeMs >= start && currentTimeMs < end) {
        child.morphTargetInfluences[shapeIndex] = 0.5;
      }
    }
  });
}
