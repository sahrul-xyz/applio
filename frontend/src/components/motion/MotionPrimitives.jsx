import { motion, stagger, useReducedMotion } from 'motion/react'

const SMOOTH_OUT = [0.22, 1, 0.36, 1]

export function PageTransition({ children, className = '' }) {
  const reduce = useReducedMotion()

  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: SMOOTH_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function StaggerGroup({ children, delay = 0.1, className = '' }) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren: stagger(delay),
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className = '' }) {
  const reduce = useReducedMotion()

  return (
    <motion.div
      variants={{
        hidden: reduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' },
        visible: reduce
          ? { opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } }
          : {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              transition: { duration: 0.3, ease: 'easeOut' },
            },
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function SoftReveal({ children, className = '' }) {
  const reduce = useReducedMotion()

  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' }}
      animate={
        reduce
          ? { opacity: 1 }
          : { opacity: 1, y: 0, filter: 'blur(0px)' }
      }
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
