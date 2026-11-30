import { jobStatusLabels, kindLabels, resourceStatusLabels, type JobStatus, type Kind, type ResourceStatus } from "@/config/items";
import { deadlineLabel, deadlineTone, dueLabel } from "@/lib/format";

export function KindBadge({ kind }: { kind: Kind }) {
  return <span className={`badge badge-kind-${kind}`}>{kindLabels[kind]}</span>;
}

export function JobStatusBadge({ status }: { status: JobStatus }) {
  return <span className={`badge badge-job-${status}`}>{jobStatusLabels[status]}</span>;
}

export function ResourceStatusBadge({ status }: { status: ResourceStatus }) {
  return <span className={`badge badge-resource-${status}`}>{resourceStatusLabels[status]}</span>;
}

/** "Due in 3 days", or with an action "Apply tomorrow". Coloured by how close it is. */
export function DeadlineBadge({ date, today, action }: { date: string; today: string; action?: string }) {
  return (
    <span className={`badge badge-deadline-${deadlineTone(date, today)}`}>
      {action ? dueLabel(action, date, today) : deadlineLabel(date, today)}
    </span>
  );
}
