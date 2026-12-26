import { TRUST_AND_SAFETY_NOTICE } from '@ethswap/domain-types';
import { Card } from '@/components/ui/primitives';

export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-3xl py-6">
      <span className="section-kicker">EthSwap Policy</span>
      <h1 className="mb-5 text-3xl font-extrabold tracking-tight">
        Safety Guidance
      </h1>
      <Card className="space-y-4 text-sm leading-relaxed">
        <p style={{ color: 'var(--ink-secondary)' }}>{TRUST_AND_SAFETY_NOTICE}</p>
        <ul className="list-disc space-y-2 pl-5" style={{ color: 'var(--ink-secondary)' }}>
          <li>Always meet in well-lit public locations such as Bole Medhanialem, Kazanchis, or Meskel Square.</li>
          <li>Test electronics, cameras, and power tools thoroughly before confirming completion.</li>
          <li>Keep all proposal negotiations and messages inside EthSwap so the agreement timeline is preserved.</li>
          <li>Never send cash in advance to strangers; handle any agreed ETB cash difference in person at handover.</li>
          <li>Use the Report button immediately if you encounter prohibited items, harassment, or suspected scams.</li>
        </ul>
      </Card>
    </div>
  );
}
