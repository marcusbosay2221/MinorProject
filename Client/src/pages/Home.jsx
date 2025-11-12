// src/pages/Home.jsx
import { useMemo, useState } from "react";
import { AppShell } from "../components/layout/AppShell.jsx";
import { LiveMap } from "../components/map/LiveMap.jsx";

export default function Home() {
    const [room, setRoom] = useState("route:A");
    const [lastUpdate, setLastUpdate] = useState(null);

    const MapWrapped = useMemo(() => () => (
        <LiveMap room={room} onAnyMove={(t) => setLastUpdate(t)} />
    ), [room]);

    return (
        <div className="min-h-screen flex flex-col">
            <AppShell room={room} setRoom={setRoom} lastUpdate={lastUpdate} />
            <main className="flex-1"><MapWrapped /></main>
        </div>
    );
}
