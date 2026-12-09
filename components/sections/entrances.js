"use client";

import { motion } from "framer-motion";

// Entrance animations for the page sections.
//
// The point of this file is that the entrances are different *kinds* of
// motion, not the same one at different sizes. An earlier version varied
// direction, distance and scale between sections and every band still read
// the same while scrolling, because they were all "fade in and move a bit".
// Blurring, wiping, flipping and springing are told apart at a glance;
// 28px versus 80px is not.
//
// Each preset is a framer-motion variant pair, so a group can stagger its
// children by driving the same names.

const EASE = [0.22, 1, 0.36, 1];

export const ENTRANCES = {
  // Comes into focus without moving. Nothing else on the page holds still.
  blur: {
    hidden: { opacity: 0, filter: "blur(12px)" },
    show: { opacity: 1, filter: "blur(0px)", transition: { duration: 0.85, ease: EASE } },
  },

  // Uncovers left to right, like a line being drawn. The clip stays applied
  // once the wipe finishes, so it rests on negative insets: an inset of 0
  // would slice off anything drawn outside the box - a card's ring outline,
  // its shadow, and its corners when it lifts on hover.
  wipe: {
    hidden: { opacity: 0, clipPath: "inset(-24px 100% -24px -24px)" },
    show: { opacity: 1, clipPath: "inset(-24px -24px -24px -24px)", transition: { duration: 0.6, ease: EASE } },
  },

  // Tips upright from lying back. Needs perspective on the container, which
  // <Enter>/<EnterGroup> set.
  flip: {
    hidden: { opacity: 0, rotateX: -65, y: 24 },
    show: { opacity: 1, rotateX: 0, y: 0, transition: { duration: 0.55, ease: EASE } },
  },

  // Starts overscaled and settles back, so the picture itself moves rather
  // than the box around it.
  zoom: {
    hidden: { opacity: 0, scale: 1.18 },
    show: { opacity: 1, scale: 1, transition: { duration: 0.75, ease: EASE } },
  },

  // Rises on a spring that settles without bouncing - weight rather than
  // wobble. (Well damped on purpose: an overshoot on every card read as a toy.)
  spring: {
    hidden: { opacity: 0, y: 56 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 120, damping: 22 } },
  },

  // Grows in from small, eased on a firm spring with only a hint of give.
  pop: {
    hidden: { opacity: 0, scale: 0.7 },
    show: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 220, damping: 26 } },
  },

  // Arrives from further back: smaller, lower and out of focus, settling
  // forward into place. For layered pictures, where each plane should seem to
  // come from its own depth.
  depth: {
    hidden: { opacity: 0, scale: 0.9, y: 28, filter: "blur(6px)" },
    show: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9, ease: EASE } },
  },

  // An organic reveal: the picture opens from its centre as a growing circle.
  circle: {
    hidden: { clipPath: "circle(0% at 50% 50%)" },
    show: { clipPath: "circle(75% at 50% 50%)", transition: { duration: 1, ease: EASE } },
  },

  // Split: uncovers from the middle outward to both sides at once.
  split: {
    hidden: { opacity: 0, clipPath: "inset(-24px 50% -24px 50%)" },
    show: { opacity: 1, clipPath: "inset(-24px -24px -24px -24px)", transition: { duration: 0.8, ease: EASE } },
  },

  // Travels in from the side, far enough to read as travel.
  slideLeft: {
    hidden: { opacity: 0, x: -90 },
    show: { opacity: 1, x: 0, transition: { duration: 0.55, ease: EASE } },
  },
  slideRight: {
    hidden: { opacity: 0, x: 90 },
    show: { opacity: 1, x: 0, transition: { duration: 0.55, ease: EASE } },
  },

  // Drops from above; used for headings so they lead their content in.
  drop: {
    hidden: { opacity: 0, y: -34 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
  },
};

// `rotateX` collapses to nothing without a perspective on the parent, so any
// container that might hold a flip gets one. It is harmless otherwise.
const PERSPECTIVE = { perspective: 1000 };

// A single element entering on scroll.
export function Enter({ children, as: Component = motion.div, preset = "blur", delay = 0, className, ...props }) {
  const variants = ENTRANCES[preset] || ENTRANCES.blur;
  return (
    <Component
      data-motion=""
      className={className}
      style={PERSPECTIVE}
      initial="hidden"
      whileInView="show"
      viewport={{ once: false, margin: "-60px" }}
      variants={variants}
      transition={{ delay }}
      {...props}
    >
      {children}
    </Component>
  );
}

// A grid or list whose children enter one after another. The children are
// <EnterItem>, which inherit the named variants from here.
export function EnterGroup({ children, className, stagger = 0.09, delay = 0, ...props }) {
  return (
    <motion.div
      data-motion=""
      className={className}
      style={PERSPECTIVE}
      initial="hidden"
      whileInView="show"
      viewport={{ once: false, margin: "-60px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function EnterItem({ children, className, preset = "spring" }) {
  return (
    <motion.div data-motion="" className={className} variants={ENTRANCES[preset] || ENTRANCES.spring}>
      {children}
    </motion.div>
  );
}
