import { useState, useEffect } from "react";
import * as api from "@/lib/api";
import type { DoctorReport } from "@/lib/types";
import Icon from "@/components/Common/Icon";

interface SetupDialogProps {
  report: DoctorReport;
  onComplete: () => void;
}

export default function SetupDialog({ report, onComplete }: SetupDialogProps) {
  const [step, setStep] = useState<"check" | "installing" | "done" | "error">("check");
  const [log, setLog] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState("");

  const needsPodman = report.missing_deps.some((d) => d.includes("podman"));
  const machineStatus = report.podman_machine;

  useEffect(() => {
    if (!needsPodman && machineStatus === "running") {
      onComplete();
    }
  }, []);

  const handleSetup = async () => {
    setStep("installing");
    setLog(["Memeriksa dependencies..."]);

    if (needsPodman) {
      setLog((prev) => [...prev, "Podman belum terinstall. Menginstall via Homebrew..."]);
      try {
        const result = await api.install();
        setLog((prev) => [...prev, result]);
      } catch (e) {
        setStep("error");
        setErrorMsg(String(e));
        return;
      }
    }

    if (machineStatus === "not_initialized" || machineStatus === "stopped") {
      setLog((prev) => [...prev, "Menjalankan Podman machine..."]);
      try {
        const result = await api.ensurePodmanMachine();
        setLog((prev) => [...prev, result]);
      } catch (e) {
        setStep("error");
        setErrorMsg(String(e));
        return;
      }
    }

    setLog((prev) => [...prev, "Setup selesai!"]);

    try {
      const newReport = await api.doctor();
      if (newReport.missing_deps.length === 0 && newReport.podman_machine === "running") {
        setStep("done");
        setTimeout(onComplete, 1500);
      } else {
        setStep("error");
        setErrorMsg("Setup tidak lengkap. Coba manual: brew install podman && podman machine init && podman machine start");
      }
    } catch {
      setStep("done");
      setTimeout(onComplete, 1500);
    }
  };

  return (
    <div className="modal-overlay z-[60]">
      <div className="modal w-[480px] p-6">
        <div className="text-center mb-4">
          <div className="mb-2 flex justify-center">
            {step === "check" ? <Icon name="wrench" size={32} /> : step === "installing" ? <Icon name="clock" size={32} className="animate-spin" /> : step === "done" ? <Icon name="checkCircle" size={32} className="text-success" /> : <Icon name="xCircle" size={32} className="text-error" />}
          </div>
          <h2 className="text-lg font-semibold">Devstack Setup</h2>
          <p className="page-subtitle">
            {needsPodman
              ? "Podman diperlukan untuk menjalankan Devstack"
              : machineStatus === "not_initialized"
                ? "Podman machine perlu diinisialisasi"
                : machineStatus === "stopped"
                  ? "Podman machine perlu dijalankan"
                  : "Semua sudah siap"}
          </p>
        </div>

        <div className="rounded-lg bg-sidebar border border-border p-3 mb-4 max-h-[200px] overflow-y-auto font-mono text-[11px] leading-relaxed">
          {log.length === 0 ? (
            <span className="text-text-secondary">Menunggu...</span>
          ) : (
            log.map((line, i) => (
              <div key={i} className={line.includes("Error") || line.includes("gagal") ? "text-error" : "text-text"}>
                {">"} {line}
              </div>
            ))
          )}
        </div>

        {step === "error" && (
          <div className="rounded-md bg-error/10 px-3 py-2 text-xs text-error mb-4">{errorMsg}</div>
        )}

        <div className="flex justify-end gap-2">
          {step === "check" && (
            <>
              <button className="btn" onClick={onComplete}>Nanti Saja</button>
              <button className="btn btn-primary" onClick={handleSetup}>Setup Otomatis</button>
            </>
          )}
          {step === "error" && (
            <button className="btn btn-primary" onClick={onComplete}>Tutup</button>
          )}
          {step === "done" && (
            <button className="btn btn-primary" onClick={onComplete}>Mulai</button>
          )}
        </div>
      </div>
    </div>
  );
}
