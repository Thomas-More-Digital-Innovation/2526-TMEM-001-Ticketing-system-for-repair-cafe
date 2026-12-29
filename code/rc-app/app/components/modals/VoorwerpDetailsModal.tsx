'use client';

import { useEffect, useRef } from 'react';
import { VOORWERP_FIELDS, type VoorwerpDetails } from '@/lib/voorwerpenExport';
import Button from '../Button';

interface VoorwerpDetailsModalProps {
  readonly item: VoorwerpDetails | null;
  readonly onClose: () => void;
}

export default function VoorwerpDetailsModal({ item, onClose }: VoorwerpDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isOpen = item !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && dialog && !dialog.open) dialog.showModal();
  }, [isOpen]);

  if (!item) return null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="voorwerp-details-title"
      className="m-auto w-[calc(100%-2rem)] max-w-[658px] max-h-[calc(100%-2rem)] overflow-y-auto rounded-2xl bg-[#05293D] p-8 backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-5">
        <h2 id="voorwerp-details-title" className="text-white font-inter text-xl font-bold">
          Voorwerp {item.volgnummer}
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-x-4 gap-y-1 sm:gap-y-2.5 font-inter text-sm text-white">
          {VOORWERP_FIELDS.map(({ key, label }) => (
            <div key={key} className="contents">
              <dt className="font-semibold">{label}</dt>
              <dd className="mb-2 sm:mb-0 whitespace-pre-wrap break-words min-w-0">{item[key] || '-'}</dd>
            </div>
          ))}
        </dl>
        <Button variant="secondary" className="h-12" onClick={() => dialogRef.current?.close()}>
          Sluiten
        </Button>
      </div>
    </dialog>
  );
}
