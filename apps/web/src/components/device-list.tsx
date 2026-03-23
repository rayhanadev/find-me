"use client";

import type { Device, LocationRecord } from "@/lib/api";
import { deleteDevice } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { Button } from "@/components/ui/button";

interface DeviceListProps {
  devices: Device[];
  locations: Map<string, LocationRecord>;
  onRefresh: () => void;
  onAddDevice: () => void;
}

export function DeviceList({ devices, locations, onRefresh, onAddDevice }: DeviceListProps) {
  async function handleDelete(id: string) {
    if (!confirm("Remove this device?")) return;
    if (await deleteDevice(id)) onRefresh();
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="font-heading text-sm font-medium">Devices</h2>
        <Button size="xs" onClick={onAddDevice}>Add device</Button>
      </div>
      <div className="max-h-64 overflow-y-auto">
        {devices.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            No devices paired yet
          </div>
        ) : (
          <ul>
            {devices.map((device) => {
              const loc = locations.get(device.id);
              return (
                <li key={device.id} className="flex items-center justify-between border-b border-border px-4 py-2.5 last:border-b-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{device.name ?? device.id.slice(0, 8)}</p>
                    <p className="text-xs text-muted-foreground">
                      {loc ? timeAgo(loc.timestamp) : "Waiting for data"}
                    </p>
                  </div>
                  <Button variant="ghost" size="xs" className="ml-3 shrink-0 text-destructive hover:text-destructive" onClick={() => handleDelete(device.id)}>
                    Remove
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
