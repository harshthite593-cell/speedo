import { render, screen } from "@testing-library/react";
import RideTimeline from "./RideTimeline";
import { createT } from "../i18n";

describe("ride timeline", () => {
  const t = createT("en");
  it("shows the actual current step without inferring arrival or completion", () => {
    render(<RideTimeline t={t} ride={{ status: "accepted", createdAt: new Date(), acceptedAt: new Date() }} />);
    expect(screen.getByText("Accepted").closest("li")).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("Completed").closest("li")).not.toHaveClass("is-done");
    expect(screen.getByText(/Arrival tracking is not available/)).toBeInTheDocument();
  });
  it("does not display a timeline for an unknown status", () => {
    const { container } = render(<RideTimeline t={t} ride={{ status: "rejected" }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
