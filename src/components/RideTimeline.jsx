import { toDate } from "../utils/dates";

const steps = ["pending", "accepted", "in_progress", "completed"];
const fields = ["createdAt", "acceptedAt", "startedAt", "endedAt"];

export default function RideTimeline({ ride, t }) {
  if (!ride || !steps.includes(ride.status)) return null;
  const current = steps.indexOf(ride.status);
  return <section className="passenger-form-card ride-timeline" aria-label={t("timeline_title")}>
    <h2>{t("timeline_title")}</h2>
    <ol>{steps.map((status, index) => {
      const date = toDate(ride[fields[index]]);
      return <li key={status} className={index <= current ? "is-done" : ""} aria-current={index === current ? "step" : undefined}>
        <span aria-hidden="true">{index < current ? "✓" : index + 1}</span>
        <div><strong>{t(`timeline_${status}`)}</strong>{date && <small>{date.toLocaleString()}</small>}</div>
      </li>;
    })}</ol>
    <p>{t("timeline_note")}</p>
  </section>;
}
