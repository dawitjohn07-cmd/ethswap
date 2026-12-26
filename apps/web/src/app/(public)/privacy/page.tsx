import { Card } from '@/components/ui/primitives';

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Privacy Notice</h1>
      <Card className="space-y-3 text-sm text-slate-700">
        <p>
          EthSwap collects only the account, listing, proposal, exchange message, and moderation data required to operate item exchanges safely.
        </p>
        <p>
          We do not collect government identity documents or live GPS coordinates. Email addresses, private messages, and report details are never displayed on public member profiles.
        </p>
      </Card>
    </div>
  );
}
