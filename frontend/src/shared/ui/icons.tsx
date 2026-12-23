import type { ReactNode } from 'react';

const Line = ({
  box,
  size,
  width = 2,
  children,
}: {
  box: number;
  size: number;
  width?: number;
  children: ReactNode;
}) => (
  <svg
    width={size}
    height={size}
    viewBox={`0 0 ${box} ${box}`}
    fill="none"
    stroke="currentColor"
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const AmbulanceIcon = () => (
  <Line box={34} size={34} width={2.2}>
    <path d="M2.5 24V10h18v14M20.5 14.5h6l5 5V24M11.5 13v7M8 16.5h7" />
    <path d="M2.5 24h4M13 24h9.5M29.5 24h2" />
    <circle cx="9.7" cy="24.5" r="3.2" />
    <circle cx="26" cy="24.5" r="3.2" />
  </Line>
);

export const PatientIcon = () => (
  <Line box={28} size={28}>
    <circle cx="14" cy="9" r="4.5" />
    <path d="M5 24c.6-5.2 4.2-8 9-8s8.4 2.8 9 8" />
  </Line>
);

export const DriverIcon = () => (
  <Line box={28} size={28}>
    <circle cx="14" cy="14" r="10" />
    <circle cx="14" cy="14" r="2.6" />
    <path d="M4.5 12.5l7 .8M23.5 12.5l-7 .8M14 16.6V24" />
  </Line>
);

export const HospitalIcon = () => (
  <Line box={28} size={28}>
    <path d="M5 24V6h18v18M3 24h22M14 9.5v7M10.5 13h7M11.5 24v-4h5v4" />
  </Line>
);

export const ControlIcon = () => (
  <Line box={28} size={28}>
    <path d="M4 7l6.5-3 7 3L24 4v17l-6.5 3-7-3L4 24zM10.5 4v17M17.5 7v17" />
  </Line>
);
