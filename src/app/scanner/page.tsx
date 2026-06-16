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
  ShieldAlert,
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

type CameraErrorType = "insecure" | "permission" | "notfound" | "inuse" | "generic" | null;

function normaliseError(err: unknown): string {
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;
  return String(err);
}

function classifyError(err: unknown): CameraErrorType {
  const msg = normaliseError(err);
  if (msg.includes("NotAllowedError") || msg.includes("not allowed by the user agent") || msg.includes("Permission denied")) return "permission";
  if (msg.includes("NotFoundError") || msg.includes("Requested device not found")) return "notfound";
  if (msg.includes("NotReadableError") || msg.includes("Could not start video source")) return "inuse";
  if (msg.includes("SecurityError") || msg.includes("secure context")) return "insecure";
  if (msg.includes("OverconstrainedError") || msg.includes("environment")) return null;
  return "generic";
}

const ERROR_UI: Record<NonNullable<CameraErrorType>, { title: string; detail: string; showHttpsHint?: boolean }> = {
  insecure: {
    title: "HTTPS required for camera",
    detail: "Browsers only allow camera on secure pages. Run: npm run dev (HTTPS is now enabled automatically).",
    showHttpsHint: true,
  },
  permission: {
    title: "Camera permission denied",
    detail: "Tap the camera/lock icon in your browser's address bar → set Camera to Allow → retry.",
  },
  notfound: {
    title: "No camera found",
    detail: "This device doesn't appear to have a camera, or it isn't connected.",
  },
  inuse: {
    title: "Camera in use",
    detail: "Another app or tab is using the camera. Close it and retry.",
  },
  generic: {
    title: "Unable to access camera",
    detail: "Check your browser settings and make sure camera access is allowed for this site.",
  },
};

export default function ScannerPage() {
  const [meal, setMeal] = useState<MealKey>("lunch");
  const [log, setLog] = useState<ScanResult[]>([]);
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [camLoading, setCamLoading] = useState(false);
  const [cameraError, setCameraError] = useState<CameraErrorType>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isStartedRef = useRef(false);
  const startingRef = useRef(false);

  const cameraDivId = "qr-scanner-viewfinder";

  const safeStop = async (scanner: Html5Qrcode | null) => {
    if (!scanner || !isStartedRef.current) return;
    try { await scanner.stop(); } catch { /* ignore */ }
    finally { isStartedRef.current = false; }
  };

  const startCamera = async () => {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setCameraError("insecure");
      return;
    }
    await safeStop(scannerRef.current);
    scannerRef.current = null;
    setCameraError(null);
    setCamLoading(true);
    setScanning(true);
  };

  const stopCamera = async () => {
    await safeStop(scannerRef.current);
    setScanning(false);
  };

  const onScanSuccess = async (decodedText: string) => {
    await safeStop(scannerRef.current);
    setScanning(false);

    try {
      const res = await fetch("/api/scanner/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrToken: decodedText, meal }),
      });

      if (!res.ok) {
        let errorMsg = `Server error (${res.status})`;
        try { const e = await res.json(); errorMsg = e.error || errorMsg; } catch { /* ignore */ }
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
    } catch (error: unknown) {
      setLastResult({
        id: Date.now(),
        name: "Network Error",
        room: "",
        meal,
        time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        status: "error",
        errorMessage: error instanceof Error ? error.message : "Failed to reach server.",
      });
    }

    setTimeout(() => startCamera(), 2000);
  };

  useEffect(() => {
    let localScanner: Html5Qrcode | null = null;

    if (!scanning) return;
    if (startingRef.current) return;
    startingRef.current = true;

    const element = document.getElementById(cameraDivId);
    if (!element) {
      setScanning(false);
      setCamLoading(false);
      startingRef.current = false;
      return;
    }

    localScanner = new Html5Qrcode(cameraDivId, { verbose: false });
    scannerRef.current = localScanner;

    // qrbox as a function so it always stays centred and proportional
    const config = {
      fps: 10,
      qrbox: (w: number, h: number) => {
        const size = Math.min(w, h) * 0.65;
        return { width: Math.round(size), height: Math.round(size) };
      },
    };

    const handleCameraError = (err: unknown) => {
      const type = classifyError(err);
      setCameraError(type ?? "generic");
      setCamLoading(false);
      setScanning(false);
      startingRef.current = false;
      isStartedRef.current = false;
    };

    const tryStart = (facingMode: "environment" | "user") =>
      localScanner!
        .start({ facingMode }, config, onScanSuccess, undefined)
        .then(() => {
          isStartedRef.current = true;
          setCamLoading(false);
          setCameraError(null);
          startingRef.current = false;
        });

    tryStart("environment").catch((err) => {
      if (classifyError(err) === null) {
        tryStart("user").catch(handleCameraError);
      } else {
        handleCameraError(err);
      }
    });

    return () => {
      if (localScanner && isStartedRef.current) {
        localScanner.stop().catch(() => {});
        isStartedRef.current = false;
      }
      startingRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  useEffect(() => {
    let cancelled = false;
    const loadRecent = () => {
      if (cancelled) return;
      fetch("/api/scanner/scan/recent")
        .then((r) => r.json())
        .then((data) => { if (!cancelled) setLog(data); })
        .catch(() => {});
    };
    loadRecent();
    const interval = setInterval(loadRecent, 10000);
    return () => {
      cancelled = true;
      clearInterval(interval);
      safeStop(scannerRef.current);
      scannerRef.current = null;
      setScanning(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!lastResult) return;
    const t = setTimeout(() => setLastResult(null), 8000);
    return () => clearTimeout(t);
  }, [lastResult]);

  const errorInfo = cameraError ? ERROR_UI[cameraError] : null;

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
                disabled={scanning}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
                  meal === key
                    ? "border-ink bg-ink text-surface"
                    : "border-line bg-surface text-ink-soft hover:text-ink"
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Viewfinder ── */}
        <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-black">
          {/*
            Height is fixed so the camera feed has room to breathe.
            html5-qrcode mounts a <video> + its own scan-box inside #cameraDivId.
            We do NOT layer any extra overlay on top — that caused the double-box.
          */}
          <div className="relative" style={{ minHeight: 320 }}>

            {/* Camera feed target — html5-qrcode owns everything inside here */}
            <div id={cameraDivId} className="w-full" />

            {/* ── Idle prompt ── */}
            {!scanning && !camLoading && !cameraError && (
              <button
                onClick={startCamera}
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/60 transition-colors hover:text-white/90"
              >
                <ScanLine size={44} strokeWidth={1.25} />
                <span className="font-mono text-xs uppercase tracking-[0.2em]">
                  Tap to start camera
                </span>
              </button>
            )}

            {/* ── Loading ── */}
            {camLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black text-white/60">
                <Loader2 size={32} className="animate-spin" />
                <span className="font-mono text-xs uppercase tracking-[0.2em]">
                  Starting camera…
                </span>
              </div>
            )}

            {/* ── Error ── */}
            {errorInfo && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/90 p-6 text-center text-saffron">
                {cameraError === "insecure"
                  ? <ShieldAlert size={40} strokeWidth={1.25} />
                  : <CameraOff size={40} strokeWidth={1.25} />}

                <div>
                  <p className="text-sm font-semibold">{errorInfo.title}</p>
                  <p className="mt-1 text-xs text-white/50 leading-relaxed max-w-xs">{errorInfo.detail}</p>
                </div>

                {errorInfo.showHttpsHint && (
                  <div className="mt-1 rounded-xl bg-white/10 px-4 py-3 text-left text-xs text-white/70 space-y-1 w-full max-w-xs">
                    <p className="font-semibold text-white/90">How to fix:</p>
                    <p>• Restart dev server — HTTPS is now on by default</p>
                    <p>• Open <span className="font-mono">https://192.168.x.x:3000</span></p>
                    <p>• Accept the self-signed cert warning once</p>
                  </div>
                )}

                {cameraError !== "insecure" && (
                  <button
                    onClick={startCamera}
                    className="mt-2 flex items-center gap-2 rounded-xl bg-white/20 px-4 py-2 text-sm text-white transition-colors hover:bg-white/30"
                  >
                    <RefreshCw size={16} /> Retry
                  </button>
                )}
              </div>
            )}

            {/* ── Stop button (shown while scanning, top-right corner) ── */}
            {scanning && !cameraError && (
              <button
                onClick={stopCamera}
                className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white backdrop-blur-sm transition-colors hover:bg-black/80"
              >
                <StopCircle size={20} />
              </button>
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
              <li className="px-5 py-8 text-center text-sm text-ink-soft">No scans yet today.</li>
            ) : (
              log.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2/50">
                  <div>
                    <p className="text-sm font-medium text-ink">{entry.name}</p>
                    <p className="font-mono text-xs text-ink-soft">Room {entry.room} · {entry.meal}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs text-ink-soft">{entry.time}</p>
                    <p className={`mt-0.5 font-mono text-xs uppercase tracking-[0.1em] ${
                      entry.status === "success" ? "text-curry" : entry.status === "duplicate" ? "text-brick" : "text-saffron"
                    }`}>
                      {entry.status === "success" ? "Logged" : entry.status === "duplicate" ? "Duplicate" : "Invalid"}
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