import { setKindAction } from "@/app/actions/items";
import { copy } from "@/config/site";
import { SubmitButton } from "../submit-button";

const t = copy.today.unsorted;

/** Job / Resource / Both: one tap to sort an unsorted link. */
export function SortButtons({ id }: { id: string }) {
  return (
    <form action={setKindAction} className="sort-buttons" aria-label={t.label}>
      <input type="hidden" name="id" value={id} />
      <SubmitButton variant="secondary" name="kind" value="job">
        {t.asJob}
      </SubmitButton>
      <SubmitButton variant="secondary" name="kind" value="resource">
        {t.asResource}
      </SubmitButton>
      <SubmitButton variant="ghost" name="kind" value="both">
        {t.asBoth}
      </SubmitButton>
    </form>
  );
}
