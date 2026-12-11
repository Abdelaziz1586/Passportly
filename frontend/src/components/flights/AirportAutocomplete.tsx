'use client';

import * as React from 'react';
import { MapPin } from 'lucide-react';
import { Input } from '@/components/ui';
import { useAirportSearch } from '@/hooks/useReferenceData';
import type { AirportItem } from '@/types/reference';

interface AirportAutocompleteProps {
  id: string;
  label: string;
  placeholder?: string;
  value: string;
  error?: string;
  onChangeCode: (iataCode: string, airport?: AirportItem) => void;
}

export function AirportAutocomplete({
  id,
  label,
  placeholder = 'e.g. CAI or Cairo',
  value,
  error,
  onChangeCode,
}: AirportAutocompleteProps) {
  const [inputText, setInputText] = React.useState(value);
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setInputText(value);
  }, [value]);

  React.useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchTerm = open && inputText.trim().length >= 1 ? inputText.trim() : '';
  const { airports, isLoading } = useAirportSearch(searchTerm, 8);

  return (
    <div ref={containerRef} className="relative">
      <Input
        id={id}
        label={label}
        placeholder={placeholder}
        value={inputText}
        error={error}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          const raw = e.target.value;
          setInputText(raw);
          setOpen(true);
          onChangeCode(raw.trim().toUpperCase());
        }}
      />
      {open && inputText.trim().length >= 1 && (airports.length > 0 || isLoading) && (
        <div
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-border bg-surface p-1 shadow-lg"
        >
          {isLoading && airports.length === 0 ? (
            <p className="px-3 py-2 text-xs text-text-muted">Searching airports...</p>
          ) : (
            airports.map((airport) => (
              <button
                key={airport.id}
                type="button"
                role="option"
                aria-selected={value.toUpperCase() === airport.iataCode}
                onClick={() => {
                  setInputText(airport.iataCode);
                  setOpen(false);
                  onChangeCode(airport.iataCode, airport);
                }}
                className="flex w-full items-start justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-primary-soft cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-text">
                    {airport.cityName ? `${airport.cityName} — ` : ''}
                    {airport.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-text-subtle">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{airport.timezone}</span>
                  </p>
                </div>
                <span className="shrink-0 rounded-md bg-primary-soft px-2 py-0.5 font-mono text-xs font-bold text-primary">
                  {airport.iataCode}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
