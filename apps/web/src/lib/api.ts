export interface Device {
  id: string;
  name: string | null;
  created_at: number;
  last_seen_at: number | null;
}

export interface LocationRecord {
  id: string;
  device_id: string;
  latitude: number;
  longitude: number;
  altitude: number | null;
  speed: number | null;
  course: number | null;
  horizontal_accuracy: number | null;
  vertical_accuracy: number | null;
  motion_state: string | null;
  timestamp: string;
  created_at: number;
}

export async function fetchDevices(): Promise<Device[]> {
  const res = await fetch("/api/devices");
  if (!res.ok) return [];
  const data = await res.json();
  return data.devices;
}

export async function fetchLatestLocations(
  deviceIds: string[],
): Promise<Map<string, LocationRecord>> {
  const map = new Map<string, LocationRecord>();
  const results = await Promise.all(
    deviceIds.map(async (id) => {
      const res = await fetch(
        `/api/locations/latest?device_id=${id}`,
      );
      if (!res.ok) return null;
      const data = await res.json();
      return data.location as LocationRecord;
    }),
  );
  for (const loc of results) {
    if (loc) map.set(loc.device_id, loc);
  }
  return map;
}

export async function deleteDevice(id: string): Promise<boolean> {
  const res = await fetch(`/api/devices/${id}`, { method: "DELETE" });
  return res.ok;
}

export async function createDeviceCode(): Promise<{
  code: string;
  expires_in: number;
}> {
  const res = await fetch("/api/device-codes", { method: "POST" });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Failed to create code (${res.status})`);
  }
  return res.json();
}

export async function pollDeviceCode(
  code: string,
): Promise<{ claimed: boolean; expired: boolean }> {
  const res = await fetch(`/api/device-codes/${code}/status`);
  if (!res.ok) return { claimed: false, expired: true };
  return res.json();
}

export async function fetchLocations(params: {
  device_id?: string;
  since?: string;
  until?: string;
  limit?: number;
  order?: "asc" | "desc";
}): Promise<LocationRecord[]> {
  const search = new URLSearchParams();
  if (params.device_id) search.set("device_id", params.device_id);
  if (params.since) search.set("since", params.since);
  if (params.until) search.set("until", params.until);
  if (params.limit) search.set("limit", String(params.limit));
  if (params.order) search.set("order", params.order);
  const res = await fetch(`/api/locations?${search}`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.locations;
}

export interface ColumnMeta {
  field: string;
  label: string;
  type: "coordinate" | "number" | "timestamp" | "badge" | "text" | "speed";
  unit?: string;
}

export interface QueryResponse {
  results: LocationRecord[];
  count: number;
  has_more: boolean;
  parsed: { filters: unknown[]; errors: string[] };
  columns: ColumnMeta[];
}

export async function executeQuery(
  query: string,
  options?: { limit?: number; offset?: number },
): Promise<QueryResponse> {
  const res = await fetch("/api/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, ...options }),
  });
  return res.json();
}
