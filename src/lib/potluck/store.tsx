import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from "react";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import type { PotluckAction } from "./actions";
import { applyPotluckAction, getPotluck } from "./potluck.functions";
import type { Result } from "./rules";
import type { Potluck } from "./types";

/** The shared potluck, saved in Lovable Cloud. Refreshes every few seconds so new signups show up. */
export const potluckQuery = queryOptions({
  queryKey: ["potluck"],
  queryFn: () => getPotluck(),
  refetchInterval: 15_000,
  refetchOnWindowFocus: true,
});

type Store = {
  potluck: Potluck;
  run: (action: PotluckAction) => Promise<Result>;
};

const PotluckContext = createContext<Store | null>(null);

export function PotluckProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data: potluck } = useSuspenseQuery(potluckQuery);
  const saving = useRef(false);

  const run = useCallback(
    async (action: PotluckAction): Promise<Result> => {
      if (saving.current) return { ok: false, error: "Still saving your last change. One sec." };
      saving.current = true;
      try {
        const result = await applyPotluckAction({ data: action });
        if (result.ok) queryClient.setQueryData(potluckQuery.queryKey, result.potluck);
        else void queryClient.invalidateQueries({ queryKey: potluckQuery.queryKey });
        return result;
      } catch {
        return { ok: false, error: "Couldn't save that. Check your connection and try again." };
      } finally {
        saving.current = false;
      }
    },
    [queryClient],
  );

  const value = useMemo(() => ({ potluck, run }), [potluck, run]);
  return <PotluckContext.Provider value={value}>{children}</PotluckContext.Provider>;
}

export function usePotluck(): Store {
  const store = useContext(PotluckContext);
  if (!store) throw new Error("usePotluck must be used inside PotluckProvider");
  return store;
}
