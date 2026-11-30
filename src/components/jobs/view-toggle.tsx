import { setJobsViewAction } from "@/app/actions/items";
import { JOB_VIEWS, jobViewLabels, type JobView } from "@/config/items";
import { copy } from "@/config/site";

/**
 * List / Board / Table switch. The choice is saved per device. Before you
 * choose, List is shown on phones and Board on laptops, so the toggle
 * highlights whichever one CSS is showing.
 */
export function JobsViewToggle({ view }: { view: JobView | null }) {
  const activeClass = (v: JobView) => {
    if (view) return v === view ? "toggle-active" : "";
    if (v === "list") return "toggle-active-small";
    if (v === "board") return "toggle-active-large";
    return "";
  };
  return (
    <form action={setJobsViewAction} className="view-toggle" aria-label={copy.jobs.views}>
      {JOB_VIEWS.map((v) => (
        <button key={v} type="submit" name="view" value={v} className={`view-toggle-option view-${v} ${activeClass(v)}`}>
          {jobViewLabels[v]}
        </button>
      ))}
    </form>
  );
}
