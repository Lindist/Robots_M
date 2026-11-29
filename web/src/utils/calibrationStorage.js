import { DEFAULT_CALIBRATION } from '../constants/robot.js';

const STORAGE_KEY = 'robot_cal';

/**
 * Load saved robot calibration settings from localStorage with safe fallbacks.
 */
export function loadCalibration() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CALIBRATION };
    const parsed = JSON.parse(raw);
    return {
      meter: Number(parsed.meter) || DEFAULT_CALIBRATION.meter,
      cm: Number(parsed.cm) || DEFAULT_CALIBRATION.cm,
      turn: Number(parsed.turn) || DEFAULT_CALIBRATION.turn,
    };
  } catch {
    return { ...DEFAULT_CALIBRATION };
  }
}

/**
 * Persist robot calibration settings to localStorage.
 */
export function saveCalibration(calibration) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        meter: Number(calibration.meter) || DEFAULT_CALIBRATION.meter,
        cm: Number(calibration.cm) || DEFAULT_CALIBRATION.cm,
        turn: Number(calibration.turn) || DEFAULT_CALIBRATION.turn,
      })
    );
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions)
  }
}
