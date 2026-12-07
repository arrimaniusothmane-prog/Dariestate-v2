import "server-only";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import {
  Commission,
  CommissionStatus,
  DashboardStats,
  PropertyStatus,
  Transaction,
  TransactionStatus,
} from "../types";
import { mockCommissions, mockTransactions } from "../data/properties";
import { readUsers } from "./db";
import { listLeads, listOffers, listVisits } from "./marketplace";
import { listProperties } from "./properties";

const DEFAULT_DB_DIR = path.join(process.cwd(), "data");
const RUNTIME_DB_DIR = process.env.VERCEL
  ? path.join("/tmp", "darestimate-data")
  : DEFAULT_DB_DIR;
const DB_FILE = path.join(RUNTIME_DB_DIR, "transactions.json");
const BUNDLED_DB_FILE = path.join(DEFAULT_DB_DIR, "transactions.json");

interface TxnDb {
  transactions: Transaction[];
  commissions: Commission[];
}

function seed(): TxnDb {
  return {
    transactions: [...mockTransactions],
    commissions: [...mockCommissions],
  };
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

function readDb(): TxnDb {
  ensureDb();
  try {
    const parsed = JSON.parse(readFileSync(DB_FILE, "utf8")) as TxnDb;
    return {
      transactions: parsed.transactions ?? [],
      commissions: parsed.commissions ?? [],
    };
  } catch {
    const data = seed();
    try {
      writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
    } catch {
      // Read-only environment: return seed without persisting.
    }
    return data;
  }
}

function writeDb(db: TxnDb): void {
  try {
    mkdirSync(RUNTIME_DB_DIR, { recursive: true });
    writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch (err) {
    console.error("[transactions] Failed to persist transactions db:", err);
  }
}

export function listTransactions(): Transaction[] {
  return [...readDb().transactions];
}

export function listCommissions(): Commission[] {
  return [...readDb().commissions];
}

export function createTransaction(
  input: Omit<Transaction, "id" | "createdAt">
): Transaction {
  const db = readDb();
  const txn: Transaction = {
    ...input,
    id: `txn-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  db.transactions = [...db.transactions, txn];

  const commission: Commission = {
    id: `comm-${Date.now()}`,
    transactionId: txn.id,
    amount: txn.commissionAmount,
    percentage: txn.commissionPercentage,
    status:
      txn.status === TransactionStatus.COMPLETED
        ? CommissionStatus.DUE
        : CommissionStatus.PENDING,
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    paidDate: "",
    createdAt: txn.createdAt,
  };
  db.commissions = [...db.commissions, commission];
  writeDb(db);
  return txn;
}

export function getDashboardStats(): DashboardStats {
  const transactions = listTransactions();
  const properties = listProperties();
  const completed = transactions.filter(
    (t) => t.status === TransactionStatus.COMPLETED
  );
  const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

  return {
    totalUsers: readUsers().length,
    activeProperties: properties.filter(
      (p) => p.status === PropertyStatus.PUBLISHED
    ).length,
    newProperties: properties.filter(
      (p) => new Date(p.createdAt).getTime() > monthAgo
    ).length,
    totalLeads: listLeads().length,
    visits: listVisits().length,
    offers: listOffers().length,
    completedTransactions: completed.length,
    totalRevenue: completed.reduce((sum, t) => sum + t.salePrice, 0),
    commissionRevenue: completed.reduce(
      (sum, t) => sum + t.commissionAmount,
      0
    ),
  };
}
