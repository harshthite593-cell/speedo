import { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../Firebase";
import { AuthContext } from "./AuthContext";
import { normalizeRoles } from "../utils/roles";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState([]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      if (nextUser) {
        try {
          const token = await nextUser.getIdTokenResult();
          if (active) setRoles(normalizeRoles(token.claims));
        } catch {
          if (active) setRoles([]);
        }
      } else {
        setRoles([]);
      }
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const refreshClaims = useCallback(async () => {
    if (!auth.currentUser) {
      setRoles([]);
      return [];
    }
    const token = await auth.currentUser.getIdTokenResult(true);
    const nextRoles = normalizeRoles(token.claims);
    setRoles(nextRoles);
    return nextRoles;
  }, []);

  const signOutUser = useCallback(() => signOut(auth), []);

  const getIdToken = useCallback(
    () => (auth.currentUser ? auth.currentUser.getIdToken() : Promise.resolve(null)),
    []
  );

  const value = useMemo(
    () => ({ user, loading, roles, refreshClaims, signOutUser, getIdToken }),
    [user, loading, roles, refreshClaims, signOutUser, getIdToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
