import { useEffect, useRef, useState } from "react";

export function useGeolocationStream(enabled, highAccuracy = true, minIntervalMs = 1500) {
    const [pos, setPos] = useState(null);
    const [error, setError] = useState(null);
    const watchId = useRef(null);
    const lastSent = useRef(0);

    useEffect(() => {
        if (!enabled) {
            if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
            watchId.current = null;
            return;
        }
        if (!("geolocation" in navigator)) {
            setError("Geolocation not supported");
            return;
        }
        const onOk = (p) => {
            const now = Date.now();
            if (now - lastSent.current < minIntervalMs) return;
            lastSent.current = now;
            setPos({ lat: p.coords.latitude, lng: p.coords.longitude, timestamp: p.timestamp || now });
            setError(null);
        };
        const onErr = (e) => setError(e.message);
        watchId.current = navigator.geolocation.watchPosition(onOk, onErr, {
            enableHighAccuracy: highAccuracy,
            maximumAge: 0,
            timeout: 10000,
        });
        return () => {
            if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
            watchId.current = null;
        };
    }, [enabled, highAccuracy, minIntervalMs]);

    return { pos, error };
}
