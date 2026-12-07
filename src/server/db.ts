import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { User, UserRole } from "../types";
import { mockUsers } from "../data/properties";
import { isAdminEmail } from "../lib/admin";
import { hashPassword } from "./password";

const FALLBACK_DEFAULT_PASSWORD = "demo1234";
const FALLBACK_ADMIN_PASSWORD = "Othmane@123";

export const DEFAULT_PASSWORD =
  process.env.DARESTATE_DEFAULT_PASSWORD ?? FALLBACK_DEFAULT_PASSWORD;
export const ADMIN_CONTROL_PASSWORD =
  process.env.DARESTATE_ADMIN_PASSWORD ?? FALLBACK_ADMIN_PASSWORD;

let adminPasswordWarningShown = false;

if (
  process.env.NODE_ENV === "production" &&
  // Les workers de build n'ont pas besoin du rappel : il sera affiché au démarrage serveur.
  process.env.NEXT_PHASE !== "phase-production-build" &&
  !adminPasswordWarningShown &&
  (!process.env.DARESTATE_ADMIN_PASSWORD ||
    ADMIN_CONTROL_PASSWORD === FALLBACK_ADMIN_PASSWORD)
) {
  adminPasswordWarningShown = true;
  console.warn(
    "[DarEstate] DARESTATE_ADMIN_PASSWORD non défini ou égal au mot de passe par défaut. Changez-le en production."
  );
}

export type ServerUser = User & { password: string };

const DEFAULT_DB_DIR = path.join(process.cwd(), "data");
const RUNTIME_DB_DIR = process.env.VERCEL
  ? path.join("/tmp", "darestimate-data")
  : DEFAULT_DB_DIR;
const DB_FILE = path.join(RUNTIME_DB_DIR, "users.json");
const BUNDLED_DB_FILE = path.join(DEFAULT_DB_DIR, "users.json");

const extraSeed: ServerUser[] = [
  {
    id: "agent-1",
    name: "Salma Berrada",
    email: "salma@darestimate.ma",
    phone: "+212 6 55 10 20 30",
    avatar: "",
    role: UserRole.AGENT,
    createdAt: "2025-10-02T09:00:00Z",
    isVerified: true,
    status: "ACTIF",
    companyName: "Berrada Immobilier",
    password: DEFAULT_PASSWORD,
  },
  {
    id: "buyer-2",
    name: "Karim El Fassi",
    email: "karim@example.com",
    phone: "+212 6 77 88 99 00",
    avatar: "",
    role: UserRole.BUYER,
    createdAt: "2026-01-18T11:00:00Z",
    isVerified: false,
    status: "ACTIF",
    password: DEFAULT_PASSWORD,
  },
  {
    id: "seller-3",
    name: "Nadia Tazi",
    email: "nadia@example.com",
    phone: "+212 6 44 55 66 77",
    avatar: "",
    role: UserRole.SELLER,
    createdAt: "2025-11-28T16:00:00Z",
    isVerified: true,
    status: "SUSPENDU",
    companyName: "Tazi Conseils",
    password: DEFAULT_PASSWORD,
  },
  {
    id: "agent-2",
    name: "Omar Chraibi",
    email: "omar@darestimate.ma",
    phone: "+212 6 33 22 11 00",
    avatar: "",
    role: UserRole.AGENT,
    createdAt: "2025-12-12T10:00:00Z",
    isVerified: true,
    status: "ACTIF",
    password: DEFAULT_PASSWORD,
  },
];

function seed(): ServerUser[] {
  const fromMock: ServerUser[] = mockUsers.map((u) => ({
    ...u,
    status: u.status ?? "ACTIF",
    password: hashPassword(
      isAdminEmail(u.email) ? ADMIN_CONTROL_PASSWORD : DEFAULT_PASSWORD
    ),
  }));
  return [
    ...fromMock,
    ...extraSeed.map((u) => ({
      ...u,
      password: hashPassword(u.password || DEFAULT_PASSWORD),
    })),
  ];
}

function ensureDb(): void {
  if (existsSync(DB_FILE)) return;
  mkdirSync(RUNTIME_DB_DIR, { recursive: true });

  if (BUNDLED_DB_FILE !== DB_FILE && existsSync(BUNDLED_DB_FILE)) {
    try {
      const raw = readFileSync(BUNDLED_DB_FILE, "utf8");
      writeFileSync(DB_FILE, raw, "utf8");
      return;
    } catch {
      // fall through to seed
    }
  }

  writeFileSync(DB_FILE, JSON.stringify(seed(), null, 2), "utf8");
}

export function readUsers(): ServerUser[] {
  ensureDb();
  try {
    const raw = readFileSync(DB_FILE, "utf8");
    return JSON.parse(raw) as ServerUser[];
  } catch {
    const users = seed();
    try {
      writeFileSync(DB_FILE, JSON.stringify(users, null, 2), "utf8");
    } catch {
      // Read-only environment: return seed without persisting.
    }
    return users;
  }
}

export function writeUsers(users: ServerUser[]): void {
  try {
    mkdirSync(RUNTIME_DB_DIR, { recursive: true });
    writeFileSync(DB_FILE, JSON.stringify(users, null, 2), "utf8");
  } catch (err) {
    console.error("[db] Failed to persist users db:", err);
  }
}

export function toPublicUser(user: ServerUser): User {
  const { password: _password, ...safe } = user;
  void _password;
  return {
    ...safe,
    isMainAdmin: user.role === UserRole.ADMIN && isAdminEmail(user.email),
  };
}

export function findUserByEmail(email: string): ServerUser | undefined {
  const needle = email.trim().toLowerCase();
  return readUsers().find((u) => u.email.trim().toLowerCase() === needle);
}

export function findUserById(id: string): ServerUser | undefined {
  return readUsers().find((u) => u.id === id);
}

export function normalizePhone(value: string): string {
  return value.replace(/[\s.\-()]/g, "");
}