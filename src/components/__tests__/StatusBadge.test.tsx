import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusBadge } from "../shared/StatusBadge";

describe("StatusBadge", () => {
  it("renders the correct label for 'new' status", () => {
    render(<StatusBadge status="new" />);
    expect(screen.getByText("New")).toBeDefined();
  });

  it("renders the correct label for 'pending_review' status", () => {
    render(<StatusBadge status="pending_review" />);
    expect(screen.getByText("Pending Review")).toBeDefined();
  });

  it("renders the correct label for 'accepted' status", () => {
    render(<StatusBadge status="accepted" />);
    expect(screen.getByText("Accepted")).toBeDefined();
  });

  it("renders the correct label for 'in_progress' status", () => {
    render(<StatusBadge status="in_progress" />);
    expect(screen.getByText("In Progress")).toBeDefined();
  });

  it("renders the correct label for 'complete' status", () => {
    render(<StatusBadge status="complete" />);
    expect(screen.getByText("Complete")).toBeDefined();
  });

  it("applies green color classes for 'accepted' status", () => {
    const { container } = render(<StatusBadge status="accepted" />);
    const badge = container.firstElementChild as HTMLElement;
    expect(badge.className).toContain("bg-green-50");
    expect(badge.className).toContain("text-green-700");
  });

  it("applies blue color classes for 'new' status", () => {
    const { container } = render(<StatusBadge status="new" />);
    const badge = container.firstElementChild as HTMLElement;
    expect(badge.className).toContain("bg-blue-50");
    expect(badge.className).toContain("text-blue-700");
  });

  it("applies red color classes for 'declined' status", () => {
    const { container } = render(<StatusBadge status="declined" />);
    const badge = container.firstElementChild as HTMLElement;
    expect(badge.className).toContain("bg-red-50");
    expect(badge.className).toContain("text-red-700");
  });

  it("handles unknown status gracefully with auto-generated label", () => {
    render(<StatusBadge status="some_unknown_status" />);
    expect(screen.getByText("Some Unknown Status")).toBeDefined();
  });

  it("applies fallback zinc classes for unknown status", () => {
    const { container } = render(<StatusBadge status="totally_custom" />);
    const badge = container.firstElementChild as HTMLElement;
    expect(badge.className).toContain("bg-zinc-100");
    expect(badge.className).toContain("text-zinc-500");
  });

  it("merges custom className with status styles", () => {
    const { container } = render(<StatusBadge status="new" className="ml-2" />);
    const badge = container.firstElementChild as HTMLElement;
    expect(badge.className).toContain("ml-2");
  });
});
