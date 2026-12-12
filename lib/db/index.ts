import { fileStore } from "./file-store";
import { postgresStore } from "./postgres";
import type { Store } from "./store";

export { StoreError } from "./store";
export type { Store } from "./store";

export function usingPostgres(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getStore(): Store {
  return usingPostgres() ? postgresStore : fileStore;
}

export const db: Store = new Proxy({} as Store, {
  get(_target, prop: string) {
    const store = getStore() as unknown as Record<string, unknown>;
    return store[prop];
  },
});

export const listProjects = () => getStore().listProjects();
export const getProject = (id: string) => getStore().getProject(id);
export const getProjectSummary = (id: string) => getStore().getProjectSummary(id);
export const listProjectSummaries = () => getStore().listProjectSummaries();
export const listPurchaseOrders = (id: string) => getStore().listPurchaseOrders(id);
export const listCardPurchases = (id: string) => getStore().listCardPurchases(id);
export const listLaborEntries = (id: string) => getStore().listLaborEntries(id);
