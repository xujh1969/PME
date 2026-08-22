export function findNearestAnchorIndex(anchorOffsets, viewportOffset) {
  if (!anchorOffsets.length) {
    return null;
  }
  let nearestIndex = 0;
  let nearestDistance = Math.abs(anchorOffsets[0] - viewportOffset);
  for (let index = 1; index < anchorOffsets.length; index += 1) {
    const distance = Math.abs(anchorOffsets[index] - viewportOffset);
    if (distance <= nearestDistance) {
      nearestIndex = index;
      nearestDistance = distance;
    }
  }
  return nearestIndex;
}

export function restoreScrollRatioWhenReady(
  scrollContainer,
  ratio,
  scheduleFrame = requestAnimationFrame,
  maxAttempts = 30,
  onRestored = null,
) {
  if (!scrollContainer) {
    return;
  }
  const normalizedRatio = Math.max(0, Math.min(1, Number(ratio) || 0));

  const restore = (attemptsLeft) => {
    scheduleFrame(() => {
      const maxScroll = Math.max(0, scrollContainer.scrollHeight - scrollContainer.clientHeight);
      if (maxScroll > 0 || normalizedRatio === 0 || attemptsLeft <= 1) {
        scrollContainer.scrollTop = Math.round(maxScroll * normalizedRatio);
        onRestored?.();
        return;
      }
      restore(attemptsLeft - 1);
    });
  };

  restore(Math.max(1, maxAttempts));
}
