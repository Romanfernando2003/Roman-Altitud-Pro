
import React, { useRef, useEffect } from 'react';

interface Props {
  isActive: boolean;
  altitude: number | null;
  unit: string;
}

export const TacticalCamera: React.FC<Props> = ({ isActive, altitude, unit }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isActive && videoRef.current) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
        .then(s => {
          stream = s;
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch(err => console.error("Camera access denied", err));
    }
    return () => {
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div className="fixed inset-0 z-0 bg-black">
      <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover opacity-60" />
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center border-[20px] border-white/5">
        {/* Crosshair effect */}
        <div className="w-24 h-24 border border-cyan-500/30 rounded-full flex items-center justify-center">
            <div className="w-1 h-1 bg-cyan-400 rounded-full"></div>
        </div>
      </div>
    </div>
  );
};
