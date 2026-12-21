'use client';
import { useState } from 'react';

// Per-field errors that appear after a field is touched (blur) or after the first submit attempt.
// validators: { field: (value, allValues) => 'message' | '' }  — only include fields that are on screen.
export function useFormErrors(values, validators) {
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const errors = {};
  for (const [k, fn] of Object.entries(validators)) errors[k] = fn(values[k], values) || '';
  return {
    errors,
    shown: (k) => (submitted || touched[k] ? errors[k] : ''),
    blur: (k) => () => setTouched((t) => ({ ...t, [k]: true })),
    // Call on submit: marks everything visible, scrolls to the first problem, returns true when valid.
    check: () => {
      setSubmitted(true);
      const ok = !Object.values(errors).some(Boolean);
      if (!ok) setTimeout(() => document.querySelector('[data-field-error]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
      return ok;
    },
    reset: () => { setSubmitted(false); setTouched({}); },
  };
}
