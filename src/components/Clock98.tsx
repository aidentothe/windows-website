import { useEffect, useMemo, useRef, useState } from 'react';

type Props = {
  timeZone?: string; // if omitted, use browser time zone
  showSeconds?: boolean;
  hour12?: boolean; // if omitted, respect locale preference
};

export default function Clock98({ timeZone, showSeconds = true, hour12 }: Props) {
  const [now, setNow] = useState(() => new Date());
  const [zone, setZone] = useState(() =>
    timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  );
  const visHandler = useRef<() => void>();

  // Tick every second (or minute if seconds are hidden)
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), showSeconds ? 1000 : 60_000);
    return () => clearInterval(interval);
  }, [showSeconds]);

  // Detect changes in browser time zone (rare, but can happen when DST flips or OS setting changes)
  useEffect(() => {
    if (timeZone) return; // controlled by prop
    const check = () => {
      const current = Intl.DateTimeFormat().resolvedOptions().timeZone;
      setZone((z) => (z !== current ? current : z));
    };
    const id = setInterval(check, 60_000);
    visHandler.current = check;
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [timeZone]);

  useEffect(() => {
    if (timeZone) setZone(timeZone);
  }, [timeZone]);

  const fmt = useMemo(() =>
    new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: showSeconds ? '2-digit' : undefined,
      hour12,
      timeZone: zone,
      timeZoneName: 'short',
    }),
  [zone, showSeconds, hour12]);

  const fullTitle = useMemo(() =>
    new Intl.DateTimeFormat(undefined, {
      dateStyle: 'full',
      timeStyle: 'full',
      timeZone: zone,
    }).format(now),
  [zone, now]);

  return (
    <span className="clock98" title={fullTitle} aria-live="polite">
      {fmt.format(now)}
    </span>
  );
}

