const P = ({ children, size = 22, ...r }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...r}>{children}</svg>
);
export const HomeIcon = (p) => <P {...p}><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v9.5h13V10" /><path d="M10 19.5v-5h4v5" /></P>;
export const ChartIcon = (p) => <P {...p}><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" /></P>;
export const PlusIcon = (p) => <P {...p}><path d="M12 5v14M5 12h14" /></P>;
export const TargetIcon = (p) => <P {...p}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.2" /></P>;
export const UserIcon = (p) => <P {...p}><circle cx="12" cy="8" r="4" /><path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" /></P>;
export const BellIcon = (p) => <P {...p}><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" /><path d="M10 20a2 2 0 0 0 4 0" /></P>;
export const MailIcon = (p) => <P {...p}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></P>;
export const LockIcon = (p) => <P {...p}><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></P>;
export const ArrowUp = (p) => <P {...p}><path d="M12 19V5M6 11l6-6 6 6" /></P>;
export const ArrowDown = (p) => <P {...p}><path d="M12 5v14M6 13l6 6 6-6" /></P>;
export { Logo } from './Logo';
export const SearchIcon = (p) => <P {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></P>;
