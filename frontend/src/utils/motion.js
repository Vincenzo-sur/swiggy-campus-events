export const SPRING_SNAPPY = {
  type: 'spring',
  stiffness: 440,
  damping: 32,
  mass: 0.8,
};

export const SPRING_GENTLE = {
  type: 'spring',
  stiffness: 280,
  damping: 26,
};

export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1];

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.03,
    },
  },
};

export const fadeUpItem = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.38,
      ease: EASE_OUT_EXPO,
    },
  },
};
