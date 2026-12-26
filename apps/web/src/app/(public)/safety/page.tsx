import { TRUST_AND_SAFETY_NOTICE } from '@ethswap/domain-types';
import { Card } from '@/components/ui/primitives';

export default function SafetyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Trust & Safety Guidance</h1>
      <Card className="space-y-4 text-sm text-slate-700">
        <p>{TRUST_AND_SAFETY_NOTICE}</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Always meet in a well-lit, busy public location during daylight hours.</li>
          <li>Thoroughly inspect the item’s condition, accessories, and authenticity before handover.</li>
          <li>Keep all proposal negotiations and messages inside EthSwap so the agreement timeline is preserved.</li>
          <li>Never send cash in advance to strangers; handle any agreed ETB cash difference in person at handover.</li>
          <li>Use the Report button immediately if you encounter prohibited items, harassment, or suspected scams.</li>
        </ul>
      </Card>
    </div>
  );
}
