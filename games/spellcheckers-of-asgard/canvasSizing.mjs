export function fitCanvasToBounds(logicalWidth, logicalHeight, availableWidth, availableHeight) {
  const dimensions = [logicalWidth, logicalHeight, availableWidth, availableHeight];
  if (dimensions.some((dimension) => !Number.isFinite(dimension) || dimension <= 0)) {
    throw new RangeError('Canvas and available dimensions must be finite positive numbers.');
  }

  const scale = Math.min(availableWidth / logicalWidth, availableHeight / logicalHeight);
  return {
    width: logicalWidth * scale,
    height: logicalHeight * scale,
  };
}
