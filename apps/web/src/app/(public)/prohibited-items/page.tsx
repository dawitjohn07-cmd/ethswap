import { Card } from '@/components/ui/primitives';

export default function ProhibitedItemsPage() {
  return (
    <div className="mx-auto max-w-3xl py-6">
      <span className="section-kicker">EthSwap Policy</span>
      <h1 className="mb-5 text-3xl font-extrabold tracking-tight">
        Prohibited Items
      </h1>
      <Card className="space-y-3 text-sm leading-relaxed">
        <p style={{ color: 'var(--ink-secondary)' }}>
          Every listing on EthSwap must comply with applicable Ethiopian laws and platform safety rules.
          The following items are strictly prohibited:
        </p>
        <ul className="list-disc space-y-1.5 pl-5" style={{ color: 'var(--ink-secondary)' }}>
          <li>Weapons, firearms, ammunition, and explosives</li>
          <li>Illegal drugs, controlled substances, and prescription medications</li>
          <li>Stolen property, counterfeit or pirated goods</li>
          <li>Government-issued identity documents, passports, or financial credentials</li>
          <li>Hazardous chemicals, live animals, or recalled unsafe products</li>
        </ul>
      </Card>
    </div>
  );
}
