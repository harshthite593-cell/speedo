import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";
import RequireAuth from "./RequireAuth";
import RequireRole from "./RequireRole";
import { UnauthorizedPage, NotFoundPage } from "./StatusPages";

function authValue(overrides = {}) {
  return {
    user: null,
    loading: false,
    roles: [],
    refreshClaims: async () => [],
    signOutUser: async () => {},
    getIdToken: async () => null,
    ...overrides,
  };
}

function renderRoutes(value, initialEntry = "/private") {
  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/login" element={<div>Login page</div>} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/private" element={<div>Private content</div>} />
          </Route>
          <Route element={<RequireRole roles={["police"]} />}>
            <Route path="/police" element={<div>Police content</div>} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe("route guards", () => {
  it("redirects anonymous visitors to login", () => {
    renderRoutes(authValue(), "/private");
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  it("shows a loading state while auth resolves", () => {
    renderRoutes(authValue({ loading: true }), "/private");
    expect(screen.getByText("Checking your session…")).toBeInTheDocument();
  });

  it("renders protected content for a signed-in user", () => {
    renderRoutes(authValue({ user: { uid: "alice" } }), "/private");
    expect(screen.getByText("Private content")).toBeInTheDocument();
  });

  it("allows a user with the required custom claim", () => {
    renderRoutes(
      authValue({ user: { uid: "officer" }, roles: ["police"] }),
      "/police"
    );
    expect(screen.getByText("Police content")).toBeInTheDocument();
  });

  it("redirects a signed-in user without the required claim", () => {
    renderRoutes(authValue({ user: { uid: "rider" }, roles: [] }), "/police");
    expect(screen.getByRole("heading", { name: "Not authorized" })).toBeInTheDocument();
  });

  it("renders a 404 page for unknown routes", () => {
    renderRoutes(authValue(), "/does-not-exist");
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });
});
