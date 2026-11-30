import {useVideoConfig} from 'remotion';

/**
 * Vertical layout for the Black Friday ads. 9:16 keeps the Reels safe zones (left 70, right 150).
 * 4:5 is a feed placement with no overlaid UI, so the 860 px column is centred (left 110).
 * Copy, type sizes and timing are shared by both.
 */
const TALL = {
  left: 70, slamTop: 660, tagTop: 240, headTop: 345, productTop: 760, productScale: 1,
  phoneTop: 705, phoneScale: 1, checksTop: 640, noteTop: 1240, endTop: 330, fineTop: 1418,
};
const FEED: typeof TALL = {
  left: 110, slamTop: 400, tagTop: 40, headTop: 135, productTop: 492, productScale: 0.88,
  phoneTop: 450, phoneScale: 0.94, checksTop: 300, noteTop: 920, endTop: 80, fineTop: 1125,
};

export const useBfLayout = () => {
  const {height} = useVideoConfig();
  return {...(height === 1350 ? FEED : TALL), height};
};
