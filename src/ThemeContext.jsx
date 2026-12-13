import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const ThemeContext = createContext({
  theme: "light",
  setTheme: () => {},
});

function readSavedTheme() {
  try {
    const saved = localStorage.getItem("speedo_theme");
    return saved === "light" || saved === "dark" ? saved : "light";
  } catch {
    return "light";
  }
}

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(readSavedTheme);

  const setTheme = useCallback((nextTheme) => {
    if (nextTheme === "light" || nextTheme === "dark") {
      setThemeState(nextTheme);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("speedo_theme", theme);
    } catch {
      // Storage can be unavailable; the in-memory theme still works.
    }
  }, [theme]);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
