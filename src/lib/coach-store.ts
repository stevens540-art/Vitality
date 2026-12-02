import { promises as fs } from "fs";
import path from "path";
import type { HealthState } from "./types";
import { buildCoachDietPayload, type CoachDietPayload } from "./coach-brief";
import { EMPTY_STATE } from "./types";

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "coach-sync.json");

export interface CoachStoreFile {
  updatedAt: string;
  tokenHint: string;
  state: HealthState;
  payload: CoachDietPayload;
}

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function saveCoachSync(state: HealthState): Promise<CoachStoreFile> {
  await ensureDir();
  const payload = buildCoachDietPayload(state);
  const file: CoachStoreFile = {
    updatedAt: new Date().toISOString(),
    tokenHint: "use Authorization: Bearer <COACH_TOKEN>",
    state: {
      ...EMPTY_STATE,
      ...state,
      // Never persist bulky photos for Coach sync
      food: (state.food ?? []).map(({ photoDataUrl: _photo, ...rest }) => rest),
    },
    payload,
  };
  await fs.writeFile(STORE_PATH, JSON.stringify(file, null, 2), "utf8");
  return file;
}

export async function loadCoachSync(): Promise<CoachStoreFile | null> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    return JSON.parse(raw) as CoachStoreFile;
  } catch {
    return null;
  }
}

export function assertCoachAuth(req: Request): boolean {
  const expected = process.env.COACH_TOKEN;
  if (!expected) {
    // Local/dev convenience: allow when unset, but mark sample mode in responses elsewhere
    return true;
  }
  const header = req.headers.get("authorization") || "";
  const bearer = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : "";
  const queryToken = new URL(req.url).searchParams.get("token") || "";
  return bearer === expected || queryToken === expected;
}
