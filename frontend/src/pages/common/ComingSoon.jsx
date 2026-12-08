import { Construction } from 'lucide-react';
import { PageHeader, Panel, EmptyState } from '../../components/ui';

/** Temporary placeholder for pages of roles that are not pushed yet (removed when the last role is added). */
export default function ComingSoon() {
  return (
    <>
      <PageHeader title="Coming soon">This part of MedSync is being built and will appear in an upcoming update.</PageHeader>
      <Panel><EmptyState icon={Construction} title="Under construction" /></Panel>
    </>
  );
}
