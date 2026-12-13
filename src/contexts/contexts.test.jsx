import { act, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "../LanguageContext";
import { ThemeProvider, useTheme } from "../ThemeContext";
import { ToastProvider, useToast } from "../ToastContext";

function LanguageHarness() {
  const { language, setLanguage } = useLanguage();
  return (
    <>
      <span data-testid="language">{language}</span>
      <button onClick={() => setLanguage("mr")}>Marathi</button>
    </>
  );
}

function ThemeHarness() {
  const { theme, setTheme } = useTheme();
  return (
    <>
      <span data-testid="theme">{theme}</span>
      <button onClick={() => setTheme("light")}>Light</button>
    </>
  );
}

function ToastHarness() {
  const { showToast } = useToast();
  return (
    <>
      <button onClick={() => showToast("Saved", "success")}>Timed</button>
      <button onClick={() => showToast("Sticky", "info", 0)}>Sticky</button>
    </>
  );
}

describe("persistent UI contexts", () => {
  it("restores language, persists changes, and updates the document language", () => {
    localStorage.setItem("speedo_lang", "hi");
    render(
      <LanguageProvider>
        <LanguageHarness />
      </LanguageProvider>
    );

    expect(screen.getByTestId("language")).toHaveTextContent("hi");
    fireEvent.click(screen.getByRole("button", { name: "Marathi" }));
    expect(screen.getByTestId("language")).toHaveTextContent("mr");
    expect(document.documentElement.lang).toBe("mr");
    expect(localStorage.getItem("speedo_lang")).toBe("mr");
  });

  it("restores theme, persists changes, and updates the document theme", () => {
    localStorage.setItem("speedo_theme", "dark");
    render(
      <ThemeProvider>
        <ThemeHarness />
      </ThemeProvider>
    );

    expect(screen.getByTestId("theme")).toHaveTextContent("dark");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    fireEvent.click(screen.getByRole("button", { name: "Light" }));
    expect(screen.getByTestId("theme")).toHaveTextContent("light");
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(localStorage.getItem("speedo_theme")).toBe("light");
  });
});

describe("ToastProvider", () => {
  it("clears timed toasts and closes sticky toasts with Escape", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Timed" }));
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sticky" }));
    expect(screen.getByRole("status")).toHaveTextContent("Sticky");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
