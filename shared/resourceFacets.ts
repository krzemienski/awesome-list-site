import { z } from "zod";
import {
  RESOURCE_FORMAT_VALUES,
  RESOURCE_PROVIDER_VALUES,
  RESOURCE_SKILL_LEVEL_VALUES,
} from "./resourceFacets-core";

/**
 * Zod schemas only, for server request validation. Values, labels and types
 * live in `resourceFacets-core` and are deliberately not re-exported here, so
 * browser code that imports them from this module fails to compile instead of
 * shipping zod (#525, #528).
 */

export const resourceFormatSchema = z.enum(RESOURCE_FORMAT_VALUES);
export const resourceProviderSchema = z.enum(RESOURCE_PROVIDER_VALUES);
export const resourceSkillLevelSchema = z.enum(RESOURCE_SKILL_LEVEL_VALUES);
