import type { FamilyMember } from "./mockData";

const BASE = "/api/members/access";
export class FamilyAccessError extends Error {
  constructor(message: string, readonly code?: string) { super(message); this.name = "FamilyAccessError"; }
}
async function access<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    cache: "no-store", credentials: "same-origin",
    ...(body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new FamilyAccessError(data?.error || "Couldn’t open your brick. Please try again.", data?.code);
  return data;
}

export const currentFamilySession = () => access<{ enabled: boolean; member: FamilyMember | null }>("/session");
export const sendFamilyAccessLink = (email: string) => access<{ accepted: boolean }>("/request", { email });
export const verifyFamilyAccessLink = (token: string, remember: boolean) => access<{ member: FamilyMember }>("/verify", { token, remember });
export const updateFamilyTitle = (title: string, expectedTitle: string) => access<{ member: FamilyMember }>("/title", { title, expectedTitle });
export const endFamilySession = () => access<{ ok: boolean }>("/sign-out", {});
