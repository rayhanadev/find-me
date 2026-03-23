"use client";

import { useEffect, useState } from "react";

// Coordinates drift slowly to simulate live movement
const BASE_LAT = 40.4237;
const BASE_LON = -86.9212;

export function CoordinateTicker() {
  const [lat, setLat] = useState(BASE_LAT);
  const [lon, setLon] = useState(BASE_LON);

  useEffect(() => {
    const interval = setInterval(() => {
      setLat((v) => v + (Math.random() - 0.5) * 0.00008);
      setLon((v) => v + (Math.random() - 0.5) * 0.00008);
    }, 1200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-4 font-mono text-sm tabular-nums tracking-wide text-muted-foreground/60">
      <span>{lat.toFixed(6)}&#xb0;N</span>
      <span className="text-border">/</span>
      <span>{Math.abs(lon).toFixed(6)}&#xb0;W</span>
    </div>
  );
}
