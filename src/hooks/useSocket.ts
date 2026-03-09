"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { io, type Socket } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";

let globalSocket: Socket | null = null;
const joinedRooms = new Set<string>();
let lastEventTimestamp = Date.now();

function readToken(): string | null {
  return typeof localStorage !== "undefined"
    ? localStorage.getItem("pi_auth_token")
    : null;
}

function getSocket(): Socket {
  if (!globalSocket) {
    globalSocket = io(SOCKET_URL, {
      path: "/socket.io",
      auth: (cb) => {
        const token = readToken();
        cb(token ? { token } : {});
      },
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    globalSocket.on("connect", () => {
      for (const room of joinedRooms) {
        globalSocket!.emit("join:dashboard", room);
      }

      if (lastEventTimestamp > 0) {
        globalSocket!.emit("dashboard:catchup", lastEventTimestamp);
      }
    });
  }
  return globalSocket;
}

/**
 * Force the socket to reconnect with fresh auth from localStorage.
 * Call after login/logout so the server sees the current token.
 */
export function refreshSocketAuth(): void {
  if (!globalSocket) return;
  globalSocket.disconnect().connect();
}

function updateEventTimestamp() {
  lastEventTimestamp = Date.now();
}

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const sock = getSocket();
    socketRef.current = sock;

    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);

    sock.on("connect", handleConnect);
    sock.on("disconnect", handleDisconnect);

    if (sock.connected) setConnected(true);

    return () => {
      sock.off("connect", handleConnect);
      sock.off("disconnect", handleDisconnect);
    };
  }, []);

  const joinRoom = useCallback((room: string) => {
    joinedRooms.add(room);
    getSocket().emit("join:dashboard", room);
  }, []);

  const on = useCallback(<T>(event: string, handler: (data: T) => void) => {
    const sock = getSocket();
    const wrappedHandler = (data: T) => {
      updateEventTimestamp();
      handler(data);
    };
    sock.on(event, wrappedHandler);
    return () => {
      sock.off(event, wrappedHandler);
    };
  }, []);

  const onReconnect = useCallback((handler: () => void) => {
    const sock = getSocket();
    const reconnectHandler = () => handler();
    sock.io.on("reconnect", reconnectHandler);
    return () => {
      sock.io.off("reconnect", reconnectHandler);
    };
  }, []);

  const emit = useCallback((event: string, data?: unknown) => {
    getSocket().emit(event, data);
  }, []);

  return { socket: socketRef.current, joinRoom, on, onReconnect, emit, connected };
}
