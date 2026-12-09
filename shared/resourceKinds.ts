import { z } from "zod";
import { RESOURCE_KIND_VALUES } from "./resourceKinds-core";

/**
 * Zod schema only, for server request validation. Values, types, mappings
 * and the resolver live in `resourceKinds-core` and are deliberately not
 * re-exported here, so browser code importing them from this module fails
 * to compile instead of shipping zod.
 */

export const resourceKindSchema = z.enum(RESOURCE_KIND_VALUES);
