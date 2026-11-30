import { JOB_STATUSES, RESOURCE_STATUSES, jobStatusLabels, resourceStatusLabels, type JobStatus, type ResourceStatus } from "@/config/items";
import { copy } from "@/config/site";
import { updateJobStatusAction, updateResourceStatusAction } from "@/app/actions/items";
import { AutoSubmitSelect } from "./auto-submit-select";

const jobOptions = JOB_STATUSES.map((s) => ({ value: s, label: jobStatusLabels[s] }));
const resourceOptions = RESOURCE_STATUSES.map((s) => ({ value: s, label: resourceStatusLabels[s] }));

/** A status pill that saves as soon as you pick a new value. */
export function JobStatusSelect({ id, status }: { id: string; status: JobStatus }) {
  return (
    <form action={updateJobStatusAction}>
      <input type="hidden" name="id" value={id} />
      <AutoSubmitSelect
        name="status"
        defaultValue={status}
        options={jobOptions}
        label={copy.item.fields.status}
        className={`status-pill status-job-${status}`}
      />
    </form>
  );
}

export function ResourceStatusSelect({ id, status }: { id: string; status: ResourceStatus }) {
  return (
    <form action={updateResourceStatusAction}>
      <input type="hidden" name="id" value={id} />
      <AutoSubmitSelect
        name="status"
        defaultValue={status}
        options={resourceOptions}
        label={copy.item.fields.status}
        className={`status-pill status-resource-${status}`}
      />
    </form>
  );
}
