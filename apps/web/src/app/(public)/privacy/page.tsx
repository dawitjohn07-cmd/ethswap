import { Card } from '@/components/ui/primitives';

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl py-6">
      <span className="section-kicker">EthSwap Policy</span>
      <h1 className="mb-5 text-3xl font-extrabold tracking-tight">
        Privacy Notice
      </h1>
      <Card className="space-y-3 text-sm leading-relaxed">
        <p style={{ color: 'var(--ink-secondary)' }}>
          EthSwap collects only the account, listing, proposal, exchange message, and moderation data required to operate item exchanges safely.
        </p>
        <p style={{ color: 'var(--ink-secondary)' }}>
          We do not collect government identity documents or live GPS coordinates. Email addresses, private messages, and report details are never displayed on public member profiles.
        </p>
      </Card>
    </div>
  );
}
