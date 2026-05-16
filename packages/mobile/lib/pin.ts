/**
 * PIN management — store/verify/clear PIN using AsyncStorage.
 * PIN is stored as plain string (could be hashed in production).
 */
import { storage } from "./storage";

const PIN_KEY = "penny_pin";
const BIOMETRIC_KEY = "penny_biometric";

export const pinStorage = {
  async get(): Promise<string | null> {
    return storage.get(PIN_KEY);
  },
  async set(pin: string): Promise<void> {
    await storage.set(PIN_KEY, pin);
  },
  async clear(): Promise<void> {
    await storage.remove(PIN_KEY);
  },
  async verify(pin: string): Promise<boolean> {
    const stored = await storage.get(PIN_KEY);
    return stored === pin;
  },
  async has(): Promise<boolean> {
    const p = await storage.get(PIN_KEY);
    return p !== null && p.length > 0;
  },
  async getBiometric(): Promise<boolean> {
    const val = await storage.get(BIOMETRIC_KEY);
    return val === "true";
  },
  async setBiometric(enabled: boolean): Promise<void> {
    await storage.set(BIOMETRIC_KEY, enabled ? "true" : "false");
  },
};
