import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/** Shared stroke setup for the small hand-drawn icon set. */
function IconBase({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth={1.8}
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      focusable='false'
      {...props}
    >
      {children}
    </svg>
  );
}

export function UploadIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d='M12 15V4' />
      <path d='m7.5 8.5 4.5-4.5 4.5 4.5' />
      <path d='M4.5 15.5V18A1.5 1.5 0 0 0 6 19.5h12a1.5 1.5 0 0 0 1.5-1.5v-2.5' />
    </IconBase>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d='M12 4v11' />
      <path d='m7.5 10.5 4.5 4.5 4.5-4.5' />
      <path d='M4.5 15.5V18A1.5 1.5 0 0 0 6 19.5h12a1.5 1.5 0 0 0 1.5-1.5v-2.5' />
    </IconBase>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d='M4 7h16' />
      <path d='M4 12h16' />
      <path d='M4 17h16' />
    </IconBase>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d='M6 6l12 12' />
      <path d='M18 6 6 18' />
    </IconBase>
  );
}

export function CheckCircleIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx='12' cy='12' r='9' />
      <path d='m8 12.4 2.7 2.7 5.5-5.7' />
    </IconBase>
  );
}

export function CrossCircleIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx='12' cy='12' r='9' />
      <path d='m9 9 6 6' />
      <path d='m15 9-6 6' />
    </IconBase>
  );
}

export function CircleMinusIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx='12' cy='12' r='9' />
      <path d='M8.5 12h7' />
    </IconBase>
  );
}

export function CircleHelpIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx='12' cy='12' r='9' />
      <path d='M9.7 9.3a2.4 2.4 0 1 1 3.4 2.2c-.8.4-1.1.9-1.1 1.7' />
      <path d='M12 16.8h.01' strokeWidth={2.4} />
    </IconBase>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x='5' y='11' width='14' height='9' rx='2' />
      <path d='M8.5 11V8a3.5 3.5 0 0 1 7 0v3' />
    </IconBase>
  );
}

export function ChartBarIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x='4' y='11' width='4' height='9' rx='1' />
      <rect x='10' y='5' width='4' height='15' rx='1' />
      <rect x='16' y='14' width='4' height='6' rx='1' />
    </IconBase>
  );
}

export function ListChecksIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d='M9 6h11' />
      <path d='M9 12h11' />
      <path d='M9 18h11' />
      <path d='m3.5 6.2 1.5 1.5 2.5-2.5' />
      <path d='m3.5 12.2 1.5 1.5 2.5-2.5' />
      <path d='m3.5 18.2 1.5 1.5 2.5-2.5' />
    </IconBase>
  );
}

export function AlertTriangleIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d='M10.3 5.2 2.8 18.2A2 2 0 0 0 4.5 21h15a2 2 0 0 0 1.7-2.8L13.7 5.2a2 2 0 0 0-3.4 0Z' />
      <path d='M12 9.5v4.2' />
      <path d='M12 16.8h.01' strokeWidth={2.4} />
    </IconBase>
  );
}
