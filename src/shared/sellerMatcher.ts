export interface StudentCandidate {
  id: number;
  name: string;
  email: string;
  nis?: string;
  departmentId: number;
  isActive: boolean;
  validOmzet: number;
}

/**
 * Selects the eligible active student with the lowest valid omzet.
 * If multiple students share the lowest omzet, pick randomly or deterministically (randomFn).
 * If no eligible active students exist, returns null.
 */
export function selectAutomaticSeller(
  candidates: StudentCandidate[],
  requiredDepartmentId: number,
  randomFn: () => number = Math.random
): StudentCandidate | null {
  // 1. Filter only active students in the requested department
  const eligible = candidates.filter(
    (c) => c.isActive && c.departmentId === requiredDepartmentId
  );

  if (eligible.length === 0) {
    return null;
  }

  // 2. Find minimum valid omzet among eligible candidates
  const minOmzet = Math.min(...eligible.map((c) => c.validOmzet));

  // 3. Collect all candidates with the minimum valid omzet
  const lowestCandidates = eligible.filter((c) => c.validOmzet === minOmzet);

  // 4. If single candidate, return immediately
  if (lowestCandidates.length === 1) {
    return lowestCandidates[0];
  }

  // 5. If ties, pick fairly using randomFn
  const selectedIndex = Math.floor(randomFn() * lowestCandidates.length);
  return lowestCandidates[selectedIndex];
}
