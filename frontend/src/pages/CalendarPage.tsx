import { CalendarView } from '@/components/CalendarView';
import { UnscheduledSidebar } from '@/components/UnscheduledSidebar';
import { useLabelFilterParam } from '@/hooks/useLabelFilterParam';

export function CalendarPage() {
  const [labels, setLabels] = useLabelFilterParam();
  return (
    <div className="flex flex-col gap-4 md:flex-row">
      <UnscheduledSidebar />
      <CalendarView labels={labels} onLabelsChange={setLabels} />
    </div>
  );
}
