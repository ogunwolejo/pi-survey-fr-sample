"use client";

import { useRef, useState, useCallback } from "react";
import SignatureCanvas from "react-signature-canvas";
import { Eraser } from "lucide-react";

export interface SignatureData {
  type: "type" | "draw";
  text: string;
  imageData: string | null;
}

interface SignatureCaptureProps {
  onSignatureChange: (signature: SignatureData | null) => void;
  disabled?: boolean;
}

export function SignatureCapture({
  onSignatureChange,
  disabled = false,
}: SignatureCaptureProps) {
  const [mode, setMode] = useState<"type" | "draw">("type");
  const [typedValue, setTypedValue] = useState("");
  const canvasRef = useRef<SignatureCanvas | null>(null);

  const handleClear = useCallback(() => {
    if (canvasRef.current) {
      canvasRef.current.clear();
    }
    onSignatureChange(null);
  }, [onSignatureChange]);

  const handleCanvasEnd = useCallback(() => {
    if (canvasRef.current && !canvasRef.current.isEmpty()) {
      onSignatureChange({
        type: "draw",
        text: "Signature",
        imageData: canvasRef.current.toDataURL("image/png"),
      });
    }
  }, [onSignatureChange]);

  const handleTypedChange = useCallback(
    (value: string) => {
      setTypedValue(value);
      if (value.trim()) {
        onSignatureChange({ type: "type", text: value.trim(), imageData: null });
      } else {
        onSignatureChange(null);
      }
    },
    [onSignatureChange],
  );

  const switchMode = useCallback(
    (next: "type" | "draw") => {
      setMode(next);
      setTypedValue("");
      if (canvasRef.current) canvasRef.current.clear();
      onSignatureChange(null);
    },
    [onSignatureChange],
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-zinc-700">Your Signature *</p>
        <button
          type="button"
          onClick={() => switchMode(mode === "type" ? "draw" : "type")}
          disabled={disabled}
          className="text-xs font-medium text-[#FF8401] hover:text-[#E67601] transition-colors disabled:opacity-50"
        >
          {mode === "type" ? "Draw instead" : "Type instead"}
        </button>
      </div>

      {mode === "type" ? (
        <div className="relative">
          <input
            type="text"
            value={typedValue}
            onChange={(e) => handleTypedChange(e.target.value)}
            placeholder="Type your full legal name"
            disabled={disabled}
            className="w-full px-4 py-4 border-2 border-zinc-200 rounded-lg bg-white text-center text-2xl text-zinc-900 placeholder:text-zinc-300 focus:outline-none focus:border-[#FF8401] focus:ring-1 focus:ring-[#FF8401]/30 transition-colors disabled:opacity-50"
            style={{ fontFamily: "'Brush Script MT', 'Segoe Script', cursive" }}
          />
          <div className="absolute bottom-3 left-4 right-4 border-b border-dashed border-zinc-300 pointer-events-none" />
        </div>
      ) : (
        <div className="relative border-2 border-zinc-200 rounded-lg bg-white overflow-hidden focus-within:border-[#FF8401] focus-within:ring-1 focus-within:ring-[#FF8401]/30 transition-colors">
          <SignatureCanvas
            ref={canvasRef}
            penColor="#1a1a1a"
            canvasProps={{
              className: "w-full h-36 cursor-crosshair",
            }}
            onEnd={handleCanvasEnd}
          />
          <div className="absolute bottom-8 left-6 right-6 border-b border-dashed border-zinc-300 pointer-events-none" />
          <button
            type="button"
            onClick={handleClear}
            disabled={disabled}
            className="absolute top-2 right-2 flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200 text-zinc-500 text-xs font-medium transition-colors disabled:opacity-50"
          >
            <Eraser className="size-3" />
            Clear
          </button>
        </div>
      )}

      <p className="text-[11px] text-zinc-400 leading-relaxed">
        {mode === "type"
          ? "Your typed name will serve as your electronic signature."
          : "Use your mouse or finger to sign above."}
      </p>
    </div>
  );
}
