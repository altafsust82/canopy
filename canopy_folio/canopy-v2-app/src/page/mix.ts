/** The colour of the words, thinned: it works on light and dark pages. */
export const mix = (percent: number): string => `color-mix(in srgb,currentColor ${percent}%,transparent)`;
