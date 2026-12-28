import type { User } from "./types";

// Mock users. A real app would get these from a login session.
export const users: User[] = [
  { id: "u1", name: "Asha", role: "CREATOR" },
  { id: "u2", name: "Rahul", role: "CREATOR" },
  { id: "u3", name: "Meera", role: "REVIEWER" },
];
