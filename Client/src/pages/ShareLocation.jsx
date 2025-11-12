// src/pages/ShareLocation.jsx
import { useEffect, useMemo, useState } from "react";
import { useSocket } from "../context/SocketContext.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Switch } from "../components/ui/switch";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";

// Throttled geolocation hook with console logs for diagnostics
function useGeolocationStream(enabled, highAccuracy = true, minIntervalMs = 1500) {
    const [pos, setPos] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        let watchId = null;
        let last = 0;

        if (!enabled) return () => { if (watchId !== null) navigator.geolocation.clearWatch(watchId); };
        if (!("geolocation" in navigator)) { setError("Geolocation not supported"); return; }

        // Optional: proactively request permission on first enable (mobile-friendly)
        if (navigator.permissions && navigator.permissions.query) {
            navigator.permissions.query({ name: "geolocation" }).then((res) => {
                if (res.state === "denied") setError("Location permission denied");
            }).catch(() => { });
        }

        const ok = (p) => {
            const now = Date.now();
            if (now - last < minIntervalMs) return;
            last = now;
            const next = { lat: p.coords.latitude, lng: p.coords.longitude, timestamp: p.timestamp || now };
            // tick log
            setPos(next);
            setError(null);
        };
        const err = (e) => setError(e.message);

        watchId = navigator.geolocation.watchPosition(ok, err, {
            enableHighAccuracy: highAccuracy,
            maximumAge: 0,
            timeout: 10000,
        });

        return () => { if (watchId !== null) navigator.geolocation.clearWatch(watchId); };
    }, [enabled, highAccuracy, minIntervalMs]);

    return { pos, error };
}

export default function ShareLocation() {
    const { socket, status, setAuth } = useSocket();

    const [driverCode, setDriverCode] = useState(""); // e.g., BUS_1-9F3A
    const [busId, setBusId] = useState("BUS_1");      // UI only; server enforces from code
    const [routeId, setRouteId] = useState("A");
    const [sharing, setSharing] = useState(false);
    const [authorized, setAuthorized] = useState(false);

    const { pos, error } = useGeolocationStream(sharing && authorized, true, 1500);

    const room = useMemo(() => `bus:${busId}`, [busId]);
    const live = status === "connected" && sharing && authorized;

    // Handshake auth via provider; reconnect when code changes
    useEffect(() => {
        if (!driverCode) { setAuthorized(false); return; }
        setAuth({ driverId: driverCode });
    }, [driverCode, setAuth]);

    // Authorization/connection feedback
    useEffect(() => {
        if (!socket) return;
        const onError = (e) => {
            if (String(e?.message || "").toLowerCase().includes("unauthorized")) {
                setAuthorized(false);
            }
        };
        const onConnect = () => {
            // If a code is present and we connected, treat as authorized
            setAuthorized(!!driverCode);
        };
        socket.on("connect_error", onError);
        socket.on("connect", onConnect);
        return () => {
            socket.off("connect_error", onError);
            socket.off("connect", onConnect);
        };
    }, [socket, driverCode]);

    // Optional: join own bus room (not required to emit)
    useEffect(() => {
        if (!socket || status !== "connected") return;
        socket.emit("join", { room });
        return () => socket.emit("leave", { room });
    }, [socket, status, room]);

    // Emit location updates when authorized + sharing; includes console log
    useEffect(() => {
        if (!socket || status !== "connected" || !pos || !sharing || !authorized) return;
        const payload = {
            // server overrides busId using driverCode whitelist; sending for client debug only
            busId,
            routeId,
            lat: pos.lat,
            lng: pos.lng,
            timestamp: pos.timestamp,
        };
        socket.emit("driver:updateLocation", payload);
    }, [socket, status, pos, sharing, authorized, busId, routeId]);

    return (
        <div className="p-4 max-w-2xl mx-auto space-y-4">
            <Card>
                <CardHeader className="flex items-center justify-between">
                    <CardTitle>Share Bus Location</CardTitle>
                    <Badge variant={live ? "default" : "secondary"}>{live ? "Live" : "Idle"}</Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        <Input value={driverCode} onChange={(e) => setDriverCode(e.target.value)} placeholder="Driver Code (e.g., BUS_1-9F3A)" />
                        <Input value={busId} onChange={(e) => setBusId(e.target.value)} placeholder="Bus ID (UI only)" />
                        <Input value={routeId} onChange={(e) => setRouteId(e.target.value)} placeholder="Route ID" />
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="text-sm">Share in foreground</div>
                        <Switch checked={sharing} onCheckedChange={setSharing} disabled={!authorized} />
                    </div>

                    <Button onClick={() => setSharing((s) => !s)} disabled={!authorized}>
                        {sharing ? "Stop" : "Start"} Sharing
                    </Button>

                    <div className="text-sm text-muted-foreground">
                        Socket: {status}. {authorized ? "Authorized" : "Not authorized"}.{" "}
                        {error ? `Error: ${error}` : pos ? `Last: ${new Date(pos.timestamp).toLocaleTimeString()}` : "Waiting..."}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
