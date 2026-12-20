import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import CommuterBackground from "./CommuterBackground";

const mocked = vi.hoisted(() => ({ instances: [], fail: false }));
vi.mock("../commuters/Playground.ts", () => ({
  Playground: class {
    constructor() {
      if (mocked.fail) throw new Error("WebGL unavailable");
      this.pointAt = vi.fn(); this.scrollBy = vi.fn();
      this.setVisible = vi.fn(); this.dispose = vi.fn();
      mocked.instances.push(this);
    }
  },
}));

beforeEach(() => { mocked.instances.length = 0; mocked.fail = false; });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("site-wide commuter background", () => {
  it("reacts to button clicks and scrolling without blocking the button", async () => {
    const clicked = vi.fn();
    const view = render(<><CommuterBackground /><button onClick={clicked}>Book ride</button></>);
    await waitFor(() => expect(mocked.instances).toHaveLength(1));
    const instance = mocked.instances[0];
    const pointer = new MouseEvent("pointermove", { bubbles: true, clientX: 50, clientY: 80 });
    Object.defineProperty(pointer, "pointerType", { value: "mouse" });
    fireEvent(document, pointer);
    expect(instance.pointAt).toHaveBeenCalledWith(50, 80);
    fireEvent.click(screen.getByRole("button", { name: "Book ride" }), { detail: 1, clientX: 120, clientY: 160 });
    expect(clicked).toHaveBeenCalledOnce();
    expect(instance.pointAt).toHaveBeenCalledWith(120, 160);
    vi.stubGlobal("scrollY", 200);
    fireEvent.scroll(document);
    expect(instance.scrollBy).toHaveBeenCalledWith(200);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    fireEvent(document, new Event("visibilitychange"));
    expect(instance.setVisible).toHaveBeenLastCalledWith(false);
    view.unmount();
    expect(instance.dispose).toHaveBeenCalledOnce();
    fireEvent.scroll(document);
    expect(instance.scrollBy).toHaveBeenCalledTimes(1);
  });

  it("does not start the animation for reduced motion", async () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    render(<CommuterBackground />);
    await Promise.resolve();
    expect(mocked.instances).toHaveLength(0);
  });

  it("leaves the interface usable when WebGL fails", async () => {
    mocked.fail = true;
    const clicked = vi.fn();
    render(<><CommuterBackground /><button onClick={clicked}>Continue</button></>);
    await Promise.resolve();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(clicked).toHaveBeenCalledOnce();
  });
});
