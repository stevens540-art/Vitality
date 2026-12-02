"use client";

import { useRef, useState } from "react";
import { useHealth } from "@/lib/health-context";

export function AppleHealthPanel() {
  const { ready, state, exportHealthXml, importHealthXml } = useHealth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!ready) return <div className="py-16 text-center text-[var(--ink-soft)]">Loading…</div>;

  function downloadExport() {
    const xml = exportHealthXml();
    const blob = new Blob([xml], { type: "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vitality-health-export-${new Date().toISOString().slice(0, 10)}.xml`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Exported Apple Health–compatible XML. AirDrop or Files → import into Health on iPhone when supported, or keep as backup.");
  }

  async function onImport(file: File | null) {
    if (!file) return;
    setBusy(true);
    setMessage(null);
    try {
      if (file.name.endsWith(".zip")) {
        setMessage("Zip exports aren’t unpacked in-browser yet. Open the export on your Mac and upload export.xml from the unzipped folder.");
        return;
      }
      const text = await file.text();
      if (!text.includes("<HealthData") && !text.includes("<Record")) {
        setMessage("That file doesn’t look like an Apple Health export.xml.");
        return;
      }
      const imported = importHealthXml(text);
      setMessage(`Imported ${imported} records into Vitality.`);
    } catch {
      setMessage("Could not read that file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2.2rem] border border-[var(--line)]">
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(135deg, #0f3d2c 0%, #1f6a4a 55%, #c9d96a 140%)",
          }}
        />
        <div className="relative grid min-h-[48vh] content-end gap-6 p-6 text-white sm:p-10 lg:grid-cols-2 lg:items-end">
          <div className="animate-rise max-w-lg">
            <p className="text-xs uppercase tracking-[0.22em] text-white/70">Apple Health</p>
            <h1 className="brand-font mt-3 text-5xl sm:text-6xl">Stay in sync with Health</h1>
            <p className="mt-4 text-sm text-white/80">
              Export Vitality metrics as Health-compatible XML, or import your Apple Health
              export.xml for steps, weight, water, sleep, and nutrition.
            </p>
          </div>
          <div className="animate-rise-delay-1 rounded-3xl bg-white/12 p-5 backdrop-blur">
            <p className="text-sm text-white/75">Imported records</p>
            <p className="brand-font text-5xl">{state.appleHealth.importedRecords}</p>
            <p className="mt-2 text-xs text-white/70">
              Last import:{" "}
              {state.appleHealth.lastImportAt
                ? new Date(state.appleHealth.lastImportAt).toLocaleString()
                : "never"}
            </p>
            <p className="text-xs text-white/70">
              Last export:{" "}
              {state.appleHealth.lastExportAt
                ? new Date(state.appleHealth.lastExportAt).toLocaleString()
                : "never"}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="glass-panel animate-rise-delay-2 rounded-[1.8rem] p-6">
          <h2 className="brand-font text-3xl">Export to Health</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            Downloads an XML file with body mass, steps, active energy, dietary energy/macros,
            water, sleep, and resting heart rate from Vitality.
          </p>
          <button type="button" className="btn-primary mt-5" onClick={downloadExport}>
            Download export.xml
          </button>
        </div>

        <div className="glass-panel animate-rise-delay-2 rounded-[1.8rem] p-6">
          <h2 className="brand-font text-3xl">Import from Health</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            On iPhone: Health → profile → Export All Health Data. Unzip on a computer and upload
            the <code className="rounded bg-[var(--mist)] px-1">export.xml</code> file here.
          </p>
          <button
            type="button"
            className="btn-secondary mt-5"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            {busy ? "Importing…" : "Upload export.xml"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".xml,text/xml,application/xml,.zip"
            className="hidden"
            onChange={(e) => onImport(e.target.files?.[0] ?? null)}
          />
        </div>
      </section>

      {message ? (
        <p className="animate-rise rounded-2xl border border-[var(--line)] bg-white/70 px-4 py-3 text-sm text-[var(--ink)]">
          {message}
        </p>
      ) : null}

      <section className="glass-panel rounded-[1.8rem] p-6">
        <h2 className="brand-font text-2xl">Live HealthKit sync</h2>
        <p className="mt-2 max-w-3xl text-sm text-[var(--ink-soft)]">
          The SwiftUI companion in <code className="rounded bg-[var(--mist)] px-1">ios/</code> reads
          and writes Apple Health on device. It sends meal photos to this app&apos;s{" "}
          <code className="rounded bg-[var(--mist)] px-1">/api/analyze-food</code> endpoint, then
          saves confirmed macros into HealthKit so Watch and other apps stay in sync. Use XML
          import/export here for desktop backup; use the iOS app for live HealthKit.
        </p>
        <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-[var(--ink-soft)]">
          <li>Open <code className="rounded bg-[var(--mist)] px-1">ios/README.md</code> and generate the Xcode project.</li>
          <li>Run the web server with LAN access: <code className="rounded bg-[var(--mist)] px-1">npm run dev:lan</code>.</li>
          <li>On iPhone → Health tab, set API base URL to your Mac&apos;s IP on port 3000.</li>
        </ol>
      </section>
    </div>
  );
}
