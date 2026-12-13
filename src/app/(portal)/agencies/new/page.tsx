'use client';

import { PageHeader } from '@/components/layout/page-header';
import { PageTransition } from '@/components/motion/primitives';
import { OnboardWizard } from '@/features/agencies/onboard-wizard';

export default function NewAgencyPage() {
  return (
    <PageTransition>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Onboarding"
          title="Create a client agency"
          description="Four short steps: business, location, owner email login, then module access. Staff users are added later by the agency."
        />
        <OnboardWizard />
      </div>
    </PageTransition>
  );
}
