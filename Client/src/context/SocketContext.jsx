import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getSocket } from "../lib/socket.js";

const Ctx = createContext({ socket: null, status: "disconnected", setAuth: () => { } });

export function SocketProvider({ children }) {
    const [status, setStatus] = useState("disconnected");
    const authRef = useRef({}); // { driverId?: string }
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        const s = getSocket(() => authRef.current);
        setStatus("connecting");
        s.connect();
        const onConnect = () => setStatus("connected");
        const onDisconnect = () => setStatus("disconnected");
        s.on("connect", onConnect);
        s.on("disconnect", onDisconnect);
        setSocket(s);
        return () => {
            s.off("connect", onConnect);
            s.off("disconnect", onDisconnect);
            s.disconnect();
        };
    }, []);

    // Allow Driver tab to update driverId at runtime; force reconnect to send new auth
    const setAuth = (nextAuth) => {
        authRef.current = nextAuth || {};
        if (socket) {
            // Update auth for next attempt and reconnect
            socket.io.opts.auth = (cb) => cb(authRef.current);
            if (socket.connected) socket.disconnect();
            socket.connect();
        }
    };

    const value = useMemo(() => ({ socket, status, setAuth }), [socket, status]);
    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSocket = () => useContext(Ctx);
