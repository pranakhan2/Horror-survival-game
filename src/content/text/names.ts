/**
 * Names: the islanders, the old Order families, and the handful of people the
 * whole story turns on (who are named afresh for every island).
 */

/** Families that came off the boats from Innsmouth in 1928, or married into those that did. */
export const ORDER_SURNAMES = ['Waite', 'Gilman', 'Eliot', 'Marsh'] as const;

/** Everyone else: names from the first settlers' headstones and the ferry company's books. */
export const ISLAND_SURNAMES = [
  'Alden', 'Bascom', 'Burgess', 'Coffin', 'Crowell', 'Dyer', 'Fernald', 'Goodale', 'Hallett', 'Hobbs',
  'Kimball', 'Lunt', 'Mayhew', 'Nye', 'Osgood', 'Paine', 'Pettengill', 'Rowe', 'Sewall', 'Snow',
  'Tarbox', 'Thaxter', 'Tilton', 'Varney', 'Wetherbee', 'Wing',
] as const;

export const WOMENS_NAMES = [
  'Abigail', 'Adelaide', 'Constance', 'Cora', 'Dorothy', 'Edith', 'Eleanor', 'Frances', 'Grace', 'Harriet',
  'Ida', 'Judith', 'Lillian', 'Lois', 'Mabel', 'Margaret', 'Marion', 'Nancy', 'Patience', 'Ruth', 'Susan', 'Winifred',
] as const;

export const MENS_NAMES = [
  'Albert', 'Amos', 'Arthur', 'Calvin', 'Carl', 'Clifford', 'Daniel', 'Elmer', 'Francis', 'George',
  'Gordon', 'Harold', 'Howard', 'Isaac', 'Leonard', 'Martin', 'Owen', 'Philip', 'Raymond', 'Russell', 'Silas', 'Walter',
] as const;

/** The uncle. The player's journal calls him by it more as the days go on. */
export const UNCLE_NAMES = ['Everard', 'Ambrose', 'Nathaniel', 'Lucian', 'Horace', 'Edmund'] as const;

/** The Hierophant of the Third Oath, always a Marsh. */
export const HIEROPHANT_NAMES = ['Barnabas', 'Ephraim', 'Josiah', 'Enoch', 'Jotham', 'Asahel'] as const;

/** The librarian at Miskatonic with whom the uncle corresponded. */
export const LIBRARIAN_NAMES = ['Dr. Pruitt', 'Miss Halloran', 'Dr. Lindqvist', 'Mr. Abernathy'] as const;

/** Names for people who turn up only in writing. */
export const CORRESPONDENT_NAMES = ['Nell', 'Tom', 'Aunt Vera', 'Joe', 'Mother', 'Bess', 'Will', 'Peg'] as const;
