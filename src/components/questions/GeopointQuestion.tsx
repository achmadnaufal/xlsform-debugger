import { useState } from 'react';
import type { QuestionProps } from './types';

interface GeoValue {
  readonly lat: number;
  readonly lng: number;
}

const PLACEHOLDER_COORDS: GeoValue = { lat: -1.2921, lng: 36.8219 };

export function GeopointQuestion({ question, value, onChange, error }: QuestionProps) {
  const [captured, setCaptured] = useState(false);
  const geo = value as GeoValue | undefined;

  const handleCapture = () => {
    setCaptured(true);
    onChange(PLACEHOLDER_COORDS);
  };

  return (
    <div>
      {!captured && !geo ? (
        <button
          type="button"
          onClick={handleCapture}
          className={`rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50 ${
            error ? 'border-red-500' : 'border-gray-300'
          }`}
        >
          Get Location
        </button>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-4">
            <label className="flex-1">
              <span className="text-xs text-gray-500">Latitude</span>
              <input
                type="text"
                readOnly
                value={geo?.lat ?? ''}
                className="mt-0.5 w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm"
              />
            </label>
            <label className="flex-1">
              <span className="text-xs text-gray-500">Longitude</span>
              <input
                type="text"
                readOnly
                value={geo?.lng ?? ''}
                className="mt-0.5 w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm"
              />
            </label>
          </div>
          <p className="text-xs text-amber-600">Debug mode: placeholder coordinates</p>
        </div>
      )}
      {question.hint && (
        <p className="mt-1 text-xs text-gray-500">{question.hint}</p>
      )}
    </div>
  );
}
