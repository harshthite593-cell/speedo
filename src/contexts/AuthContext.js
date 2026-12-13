import { createContext, useContext } from "react";

export const AuthContext = createContext({
  user: null,
  loading: true,
  roles: [],
  refreshClaims: async () => {},
  signOutUser: async () => {},
  getIdToken: async () => null,
});

export function useAuth() {
  return useContext(AuthContext);
}
