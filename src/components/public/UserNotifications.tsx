"use client";
import { useState, useEffect } from "react";

interface Notification {
    id: string;
    type: string;
    title: string;
    body: string;
    isRead: boolean;
    createdAt: string;
}

export function UserNotifications() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("/api/notifications")
            .then(r => r.json())
            .then(d => setNotifications(d.notifications || []))
            .finally(() => setLoading(false));
    }, []);

    const markRead = async (id: string) => {
        await fetch("/api/notifications", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id }),
        });
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    };

    const warnings = notifications.filter(n => n.type === "warning");

    if (!warnings.length) return null;

    return (
        <div className="space-y-3">
            {warnings.map(n => (
                <div
                    key={n.id}
                    className={`border rounded-xl p-4 flex gap-3 items-start transition-opacity ${n.isRead
                            ? "border-border bg-surface opacity-60"
                            : "border-amber-300 bg-amber-50"
                        }`}
                >
                    <span className="text-xl shrink-0">⚠️</span>
                    <div className="flex-1">
                        <h4 className={`text-sm font-bold ${n.isRead ? "text-muted" : "text-amber-800"}`}>{n.title}</h4>
                        <p className={`text-xs mt-1 leading-relaxed ${n.isRead ? "text-muted" : "text-amber-700"}`}>{n.body}</p>
                        <p className="text-[10px] text-muted mt-2">{new Date(n.createdAt).toLocaleDateString()}</p>
                    </div>
                    {!n.isRead && (
                        <button
                            onClick={() => markRead(n.id)}
                            className="text-[10px] font-bold text-amber-600 hover:text-amber-800 shrink-0"
                        >
                            Dismiss
                        </button>
                    )}
                </div>
            ))}
        </div>
    );
}
