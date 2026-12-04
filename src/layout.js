// Same numbering as the seating planner: seats run down the left side of a
// long table, then back up the right side. The second VIP table continues at 13.
export const LAYOUT = {
  front: [['N', 6, 0], ['VIP', 6, 0], ['VIP', 6, 12], ['T', 6, 0]],
  rear: [['L', 15, 0], ['O', 15, 0], ['V', 15, 0], ['E', 15, 0]],
};

/** @returns {{section: string, zone: string, rows: [string, string][]}[]} */
export function longTables() {
  return Object.entries(LAYOUT).flatMap(([section, tables]) =>
    tables.map(([zone, rows, offset]) => ({
      section,
      zone,
      rows: Array.from({ length: rows }, (_, i) => [
        `${zone}${offset + i + 1}`,
        `${zone}${offset + 2 * rows - i}`,
      ]),
    })));
}
