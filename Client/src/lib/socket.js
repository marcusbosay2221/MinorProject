import { io } from "socket.io-client";

let socket = null;

// Accept an optional dynamic auth getter so Driver tab can set driverId,
// while Student tab can omit it. Auth can be a static object or a function. 
export function getSocket(getAuth) {
    if (!socket) {
        socket = io(import.meta.env.VITE_SOCKET_URL, {
            // Prefer WebSocket; fall back to polling if needed
            transports: ["websocket", "polling"],
            withCredentials: true,
            autoConnect: false,
            // Provide auth as a function so it's re-evaluated on reconnect
            auth: (cb) => {
                const a = typeof getAuth === "function" ? getAuth() : undefined;
                cb(a || {}); // students return {}
            },
        });

        // Helpful diagnostics
        socket.on("connect_error", (e) => {
            console.error("socket connect_error:", e.message);
        });
    }
    return socket;
}
