"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export function Reveal({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={false}
      whileInView={
        reduced
          ? undefined
          : { clipPath: ["inset(0 0 5% 0)", "inset(0 0 0% 0)"] }
      }
      transition={{ duration: 0.88, ease: [0.21, 0.66, 0.31, 1] }}
      viewport={{ once: true, amount: 0.24 }}
    >
      {children}
    </motion.div>
  );
}
