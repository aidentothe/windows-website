import Clock98 from './Clock98';

export default function SystemTray98({ cpu, onOpenAbout }: { cpu: number; onOpenAbout?: () => void }) {
  // System tray simplified: only clock and CPU

  return (
    <div className="tray98" role="group" aria-label="System tray">
      {/* Buttons removed intentionally to simplify the tray */}
      <Clock98 showSeconds />
      <span className="tray-cpu" title="CPU usage">CPU {cpu}%</span>
    </div>
  );
}
