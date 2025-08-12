export function blinkEyesEvery2Sec(modelMesh) {
  function doBlink() {
    let blinkProgress = 0;
    let blinkDirection = 1;
    function animateBlink() {
      if (!modelMesh) return;
      modelMesh.traverse((child) => {
        if (child.isMesh && child.morphTargetInfluences) {
          const influence = blinkProgress;
          child.morphTargetInfluences[5] = influence;   // Left Eye
          child.morphTargetInfluences[34] = influence;  // Right Eye
        }
      });
      // Fast close, slow open
      const speed = blinkDirection === 1 ? 0.3 : 0.3;
      blinkProgress += speed * blinkDirection;
      if (blinkProgress >= 1) {
        blinkProgress = 1;
        blinkDirection = -1; // Start opening
      }
      if (blinkProgress <= 0 && blinkDirection === -1) {
        return; // Blink complete
      }
      requestAnimationFrame(animateBlink);
    }
    animateBlink();
  }
  // Blink every 2s to 6s randomly
  setInterval(() => {
    doBlink();
  }, Math.floor(Math.random() * 4000) + 2000);
}
