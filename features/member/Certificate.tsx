"use client";
import { useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import { createPortal } from "react-dom";
import { shortDate } from "@/lib/format";

type Props = { name: string; event: string; date: string; organizer: string; code: string; onClose: () => void };

/** A printable certificate of attendance. "Print" can also save it as a PDF. */
export default function Certificate({ name, event, date, organizer, code, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="gp-cert" role="dialog" aria-modal="true" aria-label="Certificate">
      <div className="gp-cert-bar">
        <button className="btn" onClick={() => window.print()}>
          Print / Save as PDF
        </button>
        <button className="btn" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="gp-cert-sheet">
        <img src="/logo.png" alt="GatePass" width={70} height={70} />
        <h1>Certificate of Attendance</h1>
        <p>This certifies that</p>
        <h2>{name}</h2>
        <p>
          attended <b>{event}</b> on {shortDate(date)}
          {organizer && `, organized by ${organizer}`}.
        </p>
        {code && (
          <div className="gp-cert-verify">
            <QRCodeSVG value={`${window.location.origin}/verify/${code}`} size={92} marginSize={1} />
            <small>
              Scan to verify
              <br />
              {code}
            </small>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
