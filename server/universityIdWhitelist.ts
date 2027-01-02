/**
 * Server-side Official University ID Whitelist verifier.
 *
 * Reads the instructor-supplied list exclusively from the server environment
 * secret OFFICIAL_UNIVERSITY_IDS. Never hardcodes, invents, or exposes IDs.
 *
 * Supported formats for OFFICIAL_UNIVERSITY_IDS:
 *   - JSON array:        ["ID1", "ID2", "ID3"]
 *   - Delimited text:    comma, semicolon, or newline separated values
 *
 * Security invariant: FAILS CLOSED when OFFICIAL_UNIVERSITY_IDS is unset or
 * empty so no arbitrary or unverified student ID can start or submit the exam.
 */

import { normalizeUniversityId, UNIVERSITY_ID_PATTERN } from './finalQuizAnswerKey';

export type WhitelistCheckResult =
  | { ok: true }
  | {
      ok: false;
      code: 'whitelist_not_configured' | 'id_not_authorized';
      message: string;
    };

/**
 * Pure parser exposed for automated unit testing.
 * Returns null if the raw secret value is empty or contains no valid entries.
 */
export function parseOfficialUniversityIds(raw: string | undefined | null): Set<string> | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let entries: string[] = [];

  if (trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        entries = parsed.filter((item): item is string => typeof item === 'string');
      } else {
        return null;
      }
    } catch {
      return null;
    }
  } else {
    entries = trimmed.split(/[\r\n,;]+/);
  }

  const normalizedSet = new Set<string>();
  for (const entry of entries) {
    const normalized = normalizeUniversityId(entry);
    if (UNIVERSITY_ID_PATTERN.test(normalized)) {
      normalizedSet.add(normalized);
    }
  }

  return normalizedSet.size > 0 ? normalizedSet : null;
}

/**
 * Loads the official whitelist from process.env.OFFICIAL_UNIVERSITY_IDS on each
 * call so secret updates take effect cleanly without baking values into source.
 */
export function loadOfficialUniversityIdSet(): Set<string> | null {
  return parseOfficialUniversityIds(process.env.OFFICIAL_UNIVERSITY_IDS);
}

/**
 * Returns only whether a non-empty official whitelist is configured.
 * Never returns the list contents or entry count to public endpoints.
 */
export function isOfficialWhitelistConfigured(): boolean {
  return loadOfficialUniversityIdSet() !== null;
}

/**
 * Checks whether a normalized university ID is present in the authoritative
 * instructor-supplied whitelist. Fails closed if the whitelist is unconfigured.
 */
export function checkOfficialUniversityId(normalizedId: string): WhitelistCheckResult {
  const whitelist = loadOfficialUniversityIdSet();
  if (!whitelist) {
    return {
      ok: false,
      code: 'whitelist_not_configured',
      message:
        'Final Quiz check-in is temporarily unavailable because the official student ID list has not been configured by your instructor yet.',
    };
  }

  if (!whitelist.has(normalizeUniversityId(normalizedId))) {
    return {
      ok: false,
      code: 'id_not_authorized',
      message:
        'This University Student ID is not on the authorized class list. Please double-check your ID or contact your instructor.',
    };
  }

  return { ok: true };
}
