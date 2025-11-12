// src/components/bus/BusSubscriber.jsx
import { useEffect } from "react";
import { useSocket } from "../../context/SocketContext.jsx";

export function BusSubscriber({ room, onMove }) {
    const { socket, status } = useSocket();

    useEffect(() => {
        if (!socket || status !== "connected" || !room) return;

        socket.emit("join", { room });

        const handler = (payload) => {
            // payload: { busId, lat, lng, timestamp }
            onMove?.(payload);
        };
        socket.on("bus:move", handler);

        return () => {
            socket.emit("leave", { room });
            socket.off("bus:move", handler);
        };
    }, [socket, status, room, onMove]);

    return null;
}
