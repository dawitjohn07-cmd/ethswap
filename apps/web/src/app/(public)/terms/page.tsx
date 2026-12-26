import { Card } from '@/components/ui/primitives';

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl py-6">
      <span className="section-kicker">EthSwap Policy</span>
      <h1 className="mb-5 text-3xl font-extrabold tracking-tight">
        Terms of Service
      </h1>
      <Card className="space-y-3 text-sm leading-relaxed">
        <p style={{ color: 'var(--ink-secondary)' }}>
          EthSwap provides discovery, structured proposal workflows, and exchange agreement records.
          EthSwap does not take custody of items or money, does not process online payments, and does not provide delivery or escrow.
        </p>
        <p style={{ color: 'var(--ink-secondary)' }}>
          Members are solely responsible for ensuring they own or are authorized to exchange listed items and for accurately disclosing defects.
        </p>
      </Card>
    </div>
  );
}
