/**
 * Zod-free limits shared by browser pages and server validation. Keep this
 * module free of `zod`: public pages import it, and `shared/validation`
 * (which builds the zod schemas) does not re-export it.
 */
export const TAG_MAX_LENGTH = 50;
