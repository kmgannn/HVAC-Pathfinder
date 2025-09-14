import type { SVGProps } from 'react';

export function DashboardIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 22c-4.418 0-8-3.582-8-8s3.582-8 8-8 8 3.582 8 8-3.582 8-8 8z" />
      <path d="M12 2a8 8 0 0 0-8 8c0 1.421.372 2.764 1.051 3.95l-1.003 4.012 4.012-1.003A7.94 7.94 0 0 0 12 18a8 8 0 0 0 8-8 8 8 0 0 0-8-8z" />
      <path d="M14.3 15.7L18 12l-2-2-4 4-1-1-2 2 4 4 2-2z" />
    </svg>
  );
}
