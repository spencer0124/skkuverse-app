export function dampedSpring({ response, ratio }: { response: number; ratio: number }) {
  const stiffness = (2 * Math.PI / response) ** 2;
  return { mass: 1, stiffness, damping: 2 * ratio * Math.sqrt(stiffness) } as const;
}
