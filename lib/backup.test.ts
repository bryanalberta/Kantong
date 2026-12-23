import { describe, expect, it } from "vitest";
import { backupJson, parseBackup } from "./backup";
import { createSeed } from "./seed";

const now = new Date(2026, 11, 23, 20);
const personal = { ...createSeed(now), mode: "pribadi" as const };

describe("backup", () => {
  it("round-trips every record", () => {
    expect(parseBackup(backupJson(personal, now))).toEqual(personal);
  });

  it("rejects files that are not Kantong backups", () => {
    expect(parseBackup("bukan json")).toBeNull();
    expect(parseBackup("{}")).toBeNull();
    expect(parseBackup(JSON.stringify(personal))).toBeNull();
  });

  it("rejects a file with one broken or orphaned record", () => {
    const [first, ...rest] = personal.transactions;
    expect(parseBackup(backupJson({ ...personal, transactions: [{ ...first, amount: 1.5 }, ...rest] }, now))).toBeNull();
    expect(parseBackup(backupJson({ ...personal, transactions: [{ ...first, envelopeId: "hilang" }, ...rest] }, now))).toBeNull();
  });
});
