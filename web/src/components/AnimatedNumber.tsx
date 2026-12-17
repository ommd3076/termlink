import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';

export interface AnimatedNumberProps {
  value: number;
}

/** Integer counter that springs from its previous value to the new one. */
export function AnimatedNumber({ value }: AnimatedNumberProps) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const shown = useRef(value);

  useEffect(() => {
    if (reduce) {
      shown.current = value;
      return;
    }
    const controls = animate(shown.current, value, {
      type: 'spring',
      duration: 0.9,
      bounce: 0.1,
      onUpdate(v) {
        shown.current = v;
        setDisplay(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [value, reduce]);

  const text = (reduce ? value : display).toLocaleString('en-US');
  return <span className="mono">{text}</span>;
}
