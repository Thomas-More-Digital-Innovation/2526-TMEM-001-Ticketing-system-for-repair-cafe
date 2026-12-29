'use client';

import { useState, useEffect, useEffectEvent, useRef } from 'react';
import { BrowserQRCodeReader, type IScannerControls } from '@zxing/browser';
import Button from './Button';

interface QRScannerProps {
  readonly onScan: (data: string) => void;
  readonly onClose: () => void;
}

export default function QRScanner({ onScan, onClose }: QRScannerProps) {
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const handleScan = useEffectEvent(onScan);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let active = true;
    let scanned = false;
    let stream: MediaStream | undefined;
    let controls: IScannerControls | undefined;

    function stopCamera() {
      controls?.stop();
      stream?.getTracks().forEach(track => track.stop());
    }

    async function startCamera(preview: HTMLVideoElement) {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera API niet beschikbaar. Gebruik HTTPS of localhost.');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (!active) {
          stopCamera();
          return;
        }

        const reader = new BrowserQRCodeReader();
        controls = await reader.decodeFromStream(stream, preview, (result, _error, scanner) => {
          if (!active || scanned || !result) return;

          scanned = true;
          scanner.stop();
          stopCamera();
          handleScan(result.getText());
        });
        if (active && !scanned) {
          setReady(true);
        } else {
          stopCamera();
        }
      } catch (error) {
        stopCamera();
        if (!active || scanned) return;

        if (error instanceof Error && error.name === 'NotAllowedError') {
          setError('Cameratoegang geweigerd. Geef toestemming om QR codes te scannen.');
        } else if (error instanceof Error && error.name === 'NotFoundError') {
          setError('Geen camera gevonden op dit apparaat.');
        } else {
          setError('Kon camera niet openen. Controleer de permissies.');
        }
      }
    }

    void startCamera(video);

    return () => {
      active = false;
      stopCamera();
    };
  }, [attempt]);

  function retryPermission() {
    setError('');
    setReady(false);
    setAttempt(previous => previous + 1);
  }

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-[#03091C] rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-white text-xl font-semibold">Scan QR Code</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-300"
            aria-label="Sluiten"
          >
            <svg
              aria-hidden="true"
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mb-4 bg-red-500/10 border border-red-500 text-red-500 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {!ready && !error && (
          <div className="mb-4 rounded-lg bg-black aspect-square flex items-center justify-center">
            <div className="text-center text-white">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
              <p>Cameratoegang aanvragen...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg bg-black p-6 flex items-center justify-center">
            <div className="text-center text-white">
              <svg
                aria-hidden="true"
                className="w-16 h-16 mx-auto mb-4 text-yellow-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              <h3 className="text-lg font-semibold mb-2">Cameratoegang nodig</h3>
              <p className="text-sm text-gray-300 mb-4">
                Om QR codes te scannen heeft deze app toegang nodig tot je camera.
              </p>
              
              <div className="bg-blue-900/30 border border-blue-500/50 rounded-lg p-3 mb-4 text-xs text-left">
                <p className="font-semibold mb-2">💡 Hoe toegang verlenen:</p>
                <ol className="list-decimal list-inside space-y-1 text-gray-300">
                  <li>Klik op &quot;Toegang verlenen&quot; hieronder</li>
                  <li>Klik op &quot;Toestaan&quot; wanneer je browser vraagt om cameratoegang</li>
                  <li>Als je per ongeluk &quot;Weigeren&quot; hebt geklikt, klik dan op het camera-icoontje 📷 in de adresbalk</li>
                </ol>
              </div>
              
              <Button variant="primary" onClick={retryPermission} className="w-full">
                📷 Toegang verlenen
              </Button>
            </div>
          </div>
        )}

        <div className={ready && !error ? 'mb-4 rounded-lg overflow-hidden bg-black aspect-square' : 'hidden'}>
          <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
        </div>
        {ready && !error && (
          <p className="text-gray-400 text-sm text-center mb-4">
            Houd de QR code voor de camera
          </p>
        )}

        <Button variant="primary" onClick={onClose} className="w-full">
          Annuleren
        </Button>
      </div>
    </div>
  );
}
