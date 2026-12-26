'use client';

import React from 'react';
import { BrandLogoSvg } from '@/components/layout/app-shell';

interface AuthVisualPanelProps {
  headingPrefix: string;
  headingAccent: string;
  description: string;
  footerLabel: string;
}

export function AuthVisualPanel({
  headingPrefix,
  headingAccent,
  description,
  footerLabel,
}: AuthVisualPanelProps) {
  return (
    <div className="auth-visual">
      <img
        src="/images/auth-exchange-handover.jpg"
        alt="Members inspecting an item in person during a local EthSwap exchange"
        className="auth-visual-img"
      />
      <div className="auth-visual-scrim" aria-hidden="true" />

      <div className="auth-visual-content">
        <div className="brand" style={{ color: '#fff' }}>
          <BrandLogoSvg />
          <span className="brand-wordmark" style={{ color: '#fff' }}>
            EthSwap
          </span>
        </div>

        <div className="mt-auto pt-12">
          <h2 className="mb-3 text-4xl font-extrabold leading-tight tracking-tight text-white">
            {headingPrefix}{' '}
            <span className="serif-italic" style={{ color: '#F07B5D' }}>
              {headingAccent}
            </span>
          </h2>
          <p
            className="max-w-md text-sm leading-relaxed"
            style={{ color: 'rgba(245, 244, 240, 0.88)' }}
          >
            {description}
          </p>
          <div
            className="mono mt-6 text-xs"
            style={{ color: 'rgba(245, 244, 240, 0.68)' }}
          >
            {footerLabel}
          </div>
        </div>
      </div>
    </div>
  );
}
