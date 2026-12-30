import { motion } from 'framer-motion';
import { ReactNode } from 'react';

const EASE = [0.22, 1, 0.36, 1] as const;

const PageTransition = ({ children }: { children: ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 6 }}
    transition={{ duration: 0.24, ease: EASE }}
  >
    {children}
  </motion.div>
);

export default PageTransition;
