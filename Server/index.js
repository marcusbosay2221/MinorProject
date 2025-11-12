// server/index.js
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import "dotenv/config";

// Resolve __dirname in ESM FIRST
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Paths
// Adjust casing to match your folder exactly: "Client" vs "client"
const clientDist = path.join(__dirname, "../Client/dist");

// Env
const PORT = process.env.PORT || 3000;
const CORS_ORIGINS = (process.env.CORS_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

// Driver whitelist from env: DRIVERS="BUS_1-9F3A:BUS_1,BUS_2-1C7D:BUS_2"
const DRIVERS_RAW = process.env.DRIVERS || "";
const WHITELIST = DRIVERS_RAW.split(",").reduce((acc, pair) => {
    const [code, busId] = pair.split(":")?.map((s) => s?.trim()) || [];
    if (code && busId) acc[code] = { busId };
    return acc;
}, {});

const app = express();

// CORS for API and Socket.IO
app.use(cors({ origin: CORS_ORIGINS, credentials: true }));

// API routes (define BEFORE fallback)
// In-memory last location cache
const lastLocation = new Map();

// Latest point REST
app.get("/buses/:busId/location", (req, res) => {
    const data = lastLocation.get(req.params.busId);
    if (!data) return res.status(404).json({ ok: false });
    res.json({ ok: true, ...data });
});

// Production static (serve only if dist exists)
if (process.env.NODE_ENV === "production") {
    console.log("clientDist ->", clientDist);
    app.use(express.static(clientDist));
} else {
    app.get("/", (_req, res) => res.send("API is Running Successfully"));
}

const server = http.createServer(app);

// Socket.IO
const io = new Server(server, {
    cors: { origin: CORS_ORIGINS, methods: ["GET", "POST"], credentials: true },
    allowEIO3: false,
    transports: ["websocket", "polling"],
});

// Handshake auth for drivers
io.use((socket, next) => {
    const { driverId } = socket.handshake.auth || {};
    if (!driverId) return next(); // allow students
    const entry = WHITELIST[driverId];
    if (!entry) return next(new Error("unauthorized"));
    socket.data.busId = entry.busId;
    next();
});

// Sockets
io.on("connection", (socket) => {
    socket.on("join", ({ room }) => {
        if (typeof room === "string" && room.length < 100) socket.join(room);
    });
    socket.on("leave", ({ room }) => {
        if (typeof room === "string") socket.leave(room);
    });

    socket.on("driver:updateLocation", (p) => {
        const enforcedBusId = socket.data?.busId;
        if (!enforcedBusId) return;
        const { routeId, lat, lng, timestamp } = p || {};
        if (typeof lat !== "number" || typeof lng !== "number") return;

        const ts = typeof timestamp === "number" ? timestamp : Date.now();
        const payload = { busId: enforcedBusId, lat, lng, timestamp: ts };

        lastLocation.set(enforcedBusId, payload);

        io.to(`bus:${enforcedBusId}`).emit("bus:move", payload);
        if (routeId) io.to(`route:${routeId}`).emit("bus:move", payload);
    });
});

// FINAL SPA fallback without a path pattern to avoid path-to-regexp parsing
if (process.env.NODE_ENV === "production") {
    app.use((_req, res) => {
        res.sendFile(path.join(clientDist, "index.html"));
    });
}

// Start
server.listen(PORT, () => {
    console.log("Socket server listening on :" + PORT);
});
