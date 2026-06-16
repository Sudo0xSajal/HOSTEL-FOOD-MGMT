"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Html5Qrcode } from "html5-qrcode";
import {
  ScanLine,
  CheckCircle2,
  AlertTriangle,
  Coffee,
  Soup,
  Cookie,
  Moon,
  StopCircle,
  Loader2,
  WifiOff,
  CameraOff,
  RefreshCw,
  KeyRound,
  ArrowRight,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

type MealKey = "breakfast" | "lunch" | "snacks" | "dinner";

const MEALS: { key: MealKey; label: string; icon: typeof Coffee }[] = [
  { key: "breakfast", label: "Breakfast", icon: Coffee },
  { key: "lunch", label: "Lunch", icon: Soup },
  { key: "snacks", label: "Snacks", icon: Cookie },
  { key: "dinner", label: "Dinner", icon: Moon },
];

type ScanResult = {
  id: number;
  name: string;
  room: string;
  meal: MealKey;
  time: string;
  status: "success" | "duplicate" | "invalid" | "suspended" | "error";
  errorMessage?: string;
};

export default function ScannerPage() {
  const [meal, setMeal] = useState<MealKey>("lunch");
  const [log, setLog] = useState<ScanResult[]>([]);
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [camLoading, setCamLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const startingRef = useRef(false);
  const cameraDivId = "qr-scanner-viewfinder";

  // Helper to request camera permission explicitly
  const requestCameraPermission = async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((track) => track.stop());
      return true;
    } catch (err) {
      console.error("Permission request error:", err);
      return false;
    }
  };

  const startCamera = async () => {
    // Stop any existing scanner first
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
      } catch (e) {
        // ignore
      }
      scannerRef.current = null;
    }

    setCameraError(null);
    setCamLoading(true);
    setScanning(true);
  };

  const stopCamera = async () => {
    setScanning(false);
  };

  const onScanSuccess = async (decodedText: string) => {
    await stopCamera();
    try {
      const res = await fetch("/api/scanner/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrToken: decodedText, meal }),
      });

      if (!res.ok) {
        let errorMsg = `Server error (${res.status})`;
        try {
          const errData = await res.json();
          errorMsg = errData.error || errorMsg;
        } catch {
          // ignore JSON parse error
        }
        throw new Error(errorMsg);
      }

      const data = await res.json();

      const newEntry: ScanResult = {
        id: Date.now(),
        name: data.name || "Unknown",
        room: data.room || "",
        meal,
        time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        status: data.status,
      };
      setLastResult(newEntry);
      setLog((prev) => [newEntry, ...prev].slice(0, 8));
    } catch (error: any) {
      console.error("Scan API error:", error);
      const errorEntry: ScanResult = {
        id: Date.now(),
        name: "Network Error",
        room: "",
        meal,
        time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        status: "error",
        errorMessage: error.message || "Failed to reach server. Check your connection.",
      };
      setLastResult(errorEntry);
    }

    // Restart camera after a short delay
    setTimeout(() => startCamera(), 2000);
  };

  // Effect to initialise / clean up the scanner based on `scanning` state
  useEffect(() => {
    let scanner: Html5Qrcode | null = null;

    if (scanning) {
      // Prevent multiple start attempts
      if (startingRef.current) return;
      startingRef.current = true;

      const element = document.getElementById(cameraDivId);
      if (!element) {
        console.error("Viewfinder element not found");
        setScanning(false);
        setCamLoading(false);
        startingRef.current = false;
        return;
      }

      // Ensure any previous scanner is gone
      if (scannerRef.current) {
        scannerRef.current.stop().catch(console.error);
        scannerRef.current = null;
      }

      scanner = new Html5Qrcode(cameraDivId);
      scannerRef.current = scanner;

      // Try to start with environment camera, fallback to user if needed
      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
      };

      scanner
        .start({ facingMode: "environment" }, config, onScanSuccess, undefined)
        .then(() => {
          setCamLoading(false);
          setCameraError(null);
          startingRef.current = false;
        })
        .catch((err) => {
          console.error("Camera start error:", err);
          let errorMsg = "Unable to access camera.";

          // Try once more with 'user' facing mode as fallback
          if (err?.message?.includes("environment")) {
            scanner
              .start({ facingMode: "user" }, config, onScanSuccess, undefined)
              .then(() => {
                setCamLoading(false);
                setCameraError(null);
                startingRef.current = false;
              })
              .catch((fallbackErr) => {
                handleCameraError(fallbackErr);
              });
            return; // Don't set error yet; we're trying fallback
          }

          handleCameraError(err);
        });

      const handleCameraError = (err: any) => {
        let msg = "Unable to access camera.";
        if (err === "NotAllowedError" || err?.message?.includes("NotAllowedError")) {
          msg = "Camera permission denied. Please allow camera access in your browser settings and try again.";
        } else if (err === "NotFoundError" || err?.message?.includes("NotFoundError")) {
          msg = "No camera found on this device.";
        } else if (err === "NotReadableError" || err?.message?.includes("NotReadableError")) {
          msg = "Camera is already in use by another application.";
        } else if (err === "SecurityError" || err?.message?.includes("SecurityError")) {
          msg = "Camera access blocked due to security policy. Please use HTTPS or localhost.";
        }
        setCameraError(msg);
        setCamLoading(false);
        setScanning(false);
        startingRef.current = false;
      };
    }

    return () => {
      if (scanner) {
        scanner.stop().catch(console.error);
        scannerRef.current = null;
        startingRef.current = false;
      }
    };
  }, [scanning]);

  // Initial recent scans load + periodic refresh
  useEffect(() => {
    let cancelled = false;
    const loadRecent = () => {
      if (cancelled) return;
      fetch("/api/scanner/scan/recent")
        .then((res) => res.json())
        .then((data) => { if (!cancelled) setLog(data); })
        .catch(() => {});
    };

    loadRecent();
    const interval = setInterval(loadRecent, 10000);
    return () => {
      cancelled = true;
      clearInterval(interval);
      if (scannerRef.current) {
        scannerRef.current.stop().catch(console.error);
        scannerRef.current = null;
      }
      setScanning(false);
    };
  }, []);

  // Clear last result after 8 seconds
  useEffect(() => {
    if (!lastResult) return;
    const timer = setTimeout(() => setLastResult(null), 8000);
    return () => clearTimeout(timer);
  }, [lastResult]);

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-baseline gap-2">
            <span className="font-display text-2xl tracking-tight">Tiffin</span>
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.2em] text-ink-soft sm:inline">
              Staff Scanner
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-curry pulse-dot" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-curry" />
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
        {/* Meal selector */}
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink-soft">Scanning for</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MEALS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setMeal(key)}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
                  meal === key
                    ? "border-ink bg-ink text-surface"
                    : "border-line bg-surface text-ink-soft hover:text-ink"
                }`}
                disabled={scanning}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Viewfinder */}
        <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-ink">
          <div className="relative aspect-[4/3] sm:aspect-[16/9]">
            <div id={cameraDivId} className="h-full w-full" />

            {!scanning && !camLoading && !cameraError && (
              <button
                onClick={startCamera}
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-surface/70 transition-colors hover:text-surface"
              >
                <ScanLine size={40} strokeWidth={1.25} />
                <span className="font-mono text-xs uppercase tracking-[0.2em]">
                  Tap to start camera
                </span>
              </button>
            )}

            {camLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-surface/70">
                <Loader2 size={32} className="animate-spin" />
                <span className="font-mono text-xs uppercase tracking-[0.2em]">
                  Starting camera...
                </span>
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-saffron p-6 text-center">
                <CameraOff size={40} strokeWidth={1.25} />
                <p className="text-sm font-medium">{cameraError}</p>
                <button
                  onClick={startCamera}
                  className="mt-2 flex items-center gap-2 rounded-xl bg-surface/20 px-4 py-2 text-sm text-surface transition-colors hover:bg-surface/30"
                >
                  <RefreshCw size={16} />
                  Retry
                </button>
                <p className="text-xs text-surface/50 mt-2">
                  {typeof window !== "undefined" && !window.isSecureContext && (
                    <span>⚠️ Page not served over HTTPS. Camera may be blocked.</span>
                  )}
                </p>
              </div>
            )}

            {scanning && !cameraError && (
              <>
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(to bottom, rgba(16,23,19,0.08), rgba(0,0,0,0.15))",
                  }}
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-48 w-48 rounded-2xl border-2 border-curry/50" />
                </div>
                <button
                  onClick={stopCamera}
                  className="absolute right-3 top-3 rounded-full bg-ink/60 p-2 text-surface backdrop-blur-sm transition-colors hover:bg-ink/80"
                >
                  <StopCircle size={20} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Result banner */}
        {lastResult && (
          <div
            className={`mt-6 flap-in flex items-center gap-3 rounded-xl border px-4 py-3 ${
              lastResult.status === "success"
                ? "border-curry/30 bg-curry-soft text-curry"
                : lastResult.status === "duplicate"
                  ? "border-brick/30 bg-brick-soft text-brick"
                  : lastResult.status === "error"
                    ? "border-saffron/30 bg-saffron-soft text-saffron"
                    : "border-saffron/30 bg-saffron-soft text-saffron"
            }`}
          >
            {lastResult.status === "success" ? (
              <CheckCircle2 size={20} />
            ) : lastResult.status === "error" ? (
              <WifiOff size={20} />
            ) : (
              <AlertTriangle size={20} />
            )}
            <div className="text-sm">
              <p className="font-medium">
                {lastResult.status === "success"
                  ? `${lastResult.name} marked for ${lastResult.meal}`
                  : lastResult.status === "duplicate"
                    ? `${lastResult.name} already scanned for ${lastResult.meal}`
                    : lastResult.status === "suspended"
                      ? `${lastResult.name} is suspended`
                      : lastResult.status === "error"
                        ? lastResult.errorMessage || "Network error"
                        : "QR code is invalid"}
              </p>
              {lastResult.room && (
                <p className="font-mono text-xs opacity-80">
                  Room {lastResult.room} · {lastResult.time}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Recent scans */}
        <div className="mt-10">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink-soft">Recent scans</p>
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
            {log.length === 0 ? (
              <li className="px-5 py-8 text-center text-sm text-ink-soft">
                No scans yet today.
              </li>
            ) : (
              log.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2/50">
                  <div>
                    <p className="text-sm font-medium text-ink">{entry.name}</p>
                    <p className="font-mono text-xs text-ink-soft">
                      Room {entry.room} · {entry.meal}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs text-ink-soft">{entry.time}</p>
                    <p
                      className={`mt-0.5 font-mono text-xs uppercase tracking-[0.1em] ${
                        entry.status === "success"
                          ? "text-curry"
                          : entry.status === "duplicate"
                            ? "text-brick"
                            : "text-saffron"
                      }`}
                    >
                      {entry.status === "success"
                        ? "Logged"
                        : entry.status === "duplicate"
                          ? "Duplicate"
                          : "Invalid"}
                    </p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}