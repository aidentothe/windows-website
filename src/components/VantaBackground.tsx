import { useEffect, useRef } from 'react';
import { BackgroundController } from '../background/controller';

export default function VantaBackground() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const controller = new BackgroundController(ref.current);
    return () => controller.destroy();
  }, []);
  return <div ref={ref} id="vanta-bg" aria-hidden />;
}
