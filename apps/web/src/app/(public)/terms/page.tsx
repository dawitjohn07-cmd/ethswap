import { Card } from '@/components/ui/primitives';

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Terms of Service</h1>
      <Card className="space-y-3 text-sm text-slate-700">
        <p>
          EthSwap provides discovery, structured proposal workflows, and exchange agreement records.
          EthSwap does not take custody of items or money, does not process online payments, and does not provide delivery or escrow.
        </p>
        <p>
          Members are solely responsible for ensuring they own or are authorized to exchange listed items and for accurately disclosing defects.
        </p>
      </Card>
    </div>
  );
}
