import { sql } from "drizzle-orm";

// "Complete" means a run recorded an outcome for every field it covers. A field
// the page gave no evidence for is recorded as "not_determinable" in the
// receipt, so it counts as done and stays distinct from work never attempted.
//
// All callers alias resources as r. Require a matching committed queue
// receipt, not merely editable resource metadata or a requested model.
export const currentHaikuResult = sql`coalesce((
  r.metadata->'aiEnriched' = 'true'::jsonb
  AND r.metadata->>'aiModel' ~ '(^|/)claude-haiku-5-5(-[0-9]{8})?$'
  AND r.metadata->>'aiEnrichedAt' IS NOT NULL
  AND length(trim(r.metadata->>'suggestedCategory')) > 0
  AND jsonb_typeof(r.metadata->'confidence') = 'number'
  AND r.metadata->'confidence' BETWEEN '0.01'::jsonb AND '1'::jsonb
  AND CASE WHEN jsonb_typeof(r.metadata->'suggestedTags') = 'array'
    THEN jsonb_array_length(r.metadata->'suggestedTags') BETWEEN 3 AND 5
    ELSE false END
  AND EXISTS (
    SELECT 1 FROM enrichment_queue receipt
    WHERE receipt.resource_id = r.id AND receipt.status = 'completed'
      AND receipt.ai_metadata->>'sourceUrl' = r.url
      AND receipt.ai_metadata->>'sourceTitle' = r.title
      AND receipt.ai_metadata->>'sourceDescription' = coalesce(r.description, '')
      AND receipt.ai_metadata->>'providerModel' = r.metadata->>'aiModel'
      AND receipt.ai_metadata->>'savedAt' = r.metadata->>'aiEnrichedAt'
      AND receipt.ai_metadata->'suggestedTags' = r.metadata->'suggestedTags'
      AND receipt.ai_metadata->'suggestedCategory' = r.metadata->'suggestedCategory'
      AND receipt.ai_metadata->'confidence' = r.metadata->'confidence'
      AND jsonb_typeof(receipt.ai_metadata->'fields') = 'object'
  )
), false)`;
