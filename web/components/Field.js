'use client';
import { useId } from 'react';
import { FieldError } from './feedback';

// Input with optional leading icon, inline error and accessibility wiring.
export default function Field({ icon: Icon, error, label, className = '', ...props }) {
  const id = useId(); const eid = id + '-err';
  return (
    <div>
      {label && <label htmlFor={id} className="block text-sm font-semibold mb-1.5">{label}</label>}
      <div className="relative">
        {Icon && <Icon size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${error ? 'text-red-400' : 'text-[#a3a8c4]'}`} />}
        <input id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? eid : undefined} {...props} className={`input ${Icon ? '!pl-11' : ''} ${className}`} />
      </div>
      <FieldError id={eid}>{error}</FieldError>
    </div>
  );
}
