"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "@/lib/auth/client";
import {
  fetchDevices,
  fetchLatestLocations,
  fetchLocations,
  type Device,
  type LocationRecord,
} from "@/lib/api";
import { DeviceList } from "./device-list";
import { DeviceCodeModal } from "./device-code-modal";
import { QueryEngine } from "./query-engine";
import { Onboarding } from "./onboarding";
import { ApiKeysDialog } from "./api-keys-dialog";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const MapView = dynamic(() => import("./map").then((m) => m.MapView), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-background">
      <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary" />
    </div>
  ),
});

interface DashboardShellProps {
  userName: string;
  userImage?: string | null;
  onboard?: boolean;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function DashboardShell({ userName, userImage, onboard = false }: DashboardShellProps) {
  const router = useRouter();
  const [devices, setDevices] = useState<Device[]>([]);
  const [locations, setLocations] = useState<Map<string, LocationRecord>>(new Map());
  const [trails, setTrails] = useState<Map<string, LocationRecord[]>>(new Map());
  const [queryOverlay, setQueryOverlay] = useState<LocationRecord[] | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showApiKeys, setShowApiKeys] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(onboard);

  const refresh = useCallback(async () => {
    const devs = await fetchDevices();
    setDevices(devs);
    if (devs.length > 0) {
      const ids = devs.map((d) => d.id);
      const [locs, ...trailResults] = await Promise.all([
        fetchLatestLocations(ids),
        ...ids.map((id) =>
          fetchLocations({
            device_id: id,
            since: new Date(Date.now() - 3_600_000).toISOString(),
            order: "asc",
            limit: 500,
          }),
        ),
      ]);
      setLocations(locs);
      const trailMap = new Map<string, LocationRecord[]>();
      ids.forEach((id, i) => {
        const points = trailResults[i];
        if (points && points.length > 0) trailMap.set(id, points);
      });
      setTrails(trailMap);
    } else {
      setLocations(new Map());
      setTrails(new Map());
    }
  }, []);

  const finishOnboarding = useCallback(() => {
    setShowOnboarding(false);
    // Remove ?onboard=1 from URL without reload
    router.replace("/dashboard", { scroll: false });
    refresh();
  }, [router, refresh]);

  useEffect(() => {
    if (!showOnboarding) {
      refresh();
      const interval = setInterval(refresh, 15_000);
      return () => clearInterval(interval);
    }
  }, [refresh, showOnboarding]);

  return (
    <div className="flex h-dvh flex-col">
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between border-b border-border px-5 py-2.5">
        <div className="flex items-center gap-3">
          <h1 className="font-heading text-base font-semibold tracking-tight">FindMe</h1>
          {!showOnboarding && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  Devices
                  <span className="ml-1 tabular-nums text-muted-foreground">{devices.length}</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-80 p-0">
                <DeviceList
                  devices={devices}
                  locations={locations}
                  onRefresh={refresh}
                  onAddDevice={() => setShowModal(true)}
                />
              </PopoverContent>
            </Popover>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Avatar size="sm">
                {userImage && <AvatarImage src={userImage} alt={userName} />}
                <AvatarFallback>{getInitials(userName)}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="font-normal">
              <span className="text-sm font-medium">{userName}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setShowApiKeys(true)}>
              API Keys
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => signOut({ fetchOptions: { onSuccess: () => window.location.assign("/login") } })}
            >
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* Body */}
      {showOnboarding ? (
        <div className="flex-1 overflow-hidden">
          <Onboarding userName={userName} onComplete={finishOnboarding} />
        </div>
      ) : (
        <div className="flex flex-1 overflow-hidden">
          <div className="w-[420px] shrink-0 overflow-hidden border-r border-border">
            <QueryEngine onQueryResults={setQueryOverlay} />
          </div>
          <div className="flex-1">
            <MapView
              devices={devices}
              locations={locations}
              trails={trails}
              queryOverlay={queryOverlay}
            />
          </div>
        </div>
      )}

      <DeviceCodeModal
        open={showModal}
        onClose={() => setShowModal(false)}
        onClaimed={() => { setShowModal(false); refresh(); }}
      />
      <ApiKeysDialog
        open={showApiKeys}
        onClose={() => setShowApiKeys(false)}
      />
    </div>
  );
}
