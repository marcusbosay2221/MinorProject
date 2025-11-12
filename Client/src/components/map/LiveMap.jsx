// src/components/map/LiveMap.jsx
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { useCallback, useMemo, useState } from "react";
import { BusSubscriber } from "../bus/BusSubscriber.jsx";

const busIcon = new L.Icon({
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

function FlyTo({ center }) {
    const map = useMap();
    map.setView(center, map.getZoom(), { animate: true });
    return null;
}

export function LiveMap({ room, onAnyMove }) {
    const [pointByBus, setPointByBus] = useState({});
    const buses = Object.entries(pointByBus);
    const latest = buses.length ? buses[buses.length - 1][1] : null;
    const center = useMemo(() => (latest ? [latest.lat, latest.lng] : [23.2599, 77.4126]), [latest]);

    const onMove = useCallback((u) => {
        setPointByBus((prev) => ({ ...prev, [u.busId]: { lat: u.lat, lng: u.lng, timestamp: u.timestamp } }));
        onAnyMove?.(u.timestamp);
    }, [onAnyMove]);

    return (
        <div className="grid grid-cols-1 md:grid-cols-[1fr_320px] gap-4 p-4">
            <div className="h-[80vh] rounded border overflow-hidden">
                <MapContainer center={center} zoom={15} style={{ height: "100%", width: "100%" }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    {latest && <FlyTo center={[latest.lat, latest.lng]} />}
                    {buses.map(([busId, p]) => (
                        <Marker key={busId} position={[p.lat, p.lng]} icon={busIcon}>
                            <Popup>
                                <div className="space-y-1">
                                    <div className="font-medium">Bus {busId}</div>
                                    <div className="text-xs text-muted-foreground">Last: {new Date(p.timestamp).toLocaleTimeString()}</div>
                                </div>
                            </Popup>
                        </Marker>
                    ))}
                </MapContainer>
            </div>

            <div className="h-[80vh] rounded border p-4 overflow-auto">
                <div className="text-sm font-medium mb-2">Now on map</div>
                {buses.length === 0 && <div className="text-sm text-muted-foreground">Waiting for updates…</div>}
                {buses.map(([busId, p]) => (
                    <div key={busId} className="flex items-center justify-between border rounded px-3 py-2 mb-2">
                        <div className="font-medium">Bus {busId}</div>
                        <div className="text-xs text-muted-foreground">{new Date(p.timestamp).toLocaleTimeString()}</div>
                    </div>
                ))}
            </div>

            <BusSubscriber room={room} onMove={onMove} />
        </div>
    );
}
