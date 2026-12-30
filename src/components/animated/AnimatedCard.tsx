import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  className?: string;
  delay?: number;
  onClick?: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const AnimatedCard = ({ children, className = '', delay = 0, onClick }: Props) => (
  <motion.div
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.32, delay, ease: EASE }}
    whileHover={{ y: -3, boxShadow: 'var(--shadow-lg)' }}
    whileTap={onClick ? { scale: 0.985 } : undefined}
    className={`rounded-2xl bg-card border p-6 shadow-sm transition-colors ${onClick ? 'cursor-pointer' : ''} ${className}`}
    onClick={onClick}
  >
    {children}
  </motion.div>
);

export default AnimatedCard;
