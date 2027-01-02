# Queries the lead ran for READOUT.md (Replit Analytics, 2027-01-02)
Sent through mcp__replit__ask_question, one SELECT at a time. Fragments below are pasted in where named.

AUD(os, screen):
multiIf((os LIKE 'Windows%' AND screen='1280x1200') OR (os='Mac OS' AND screen='1366x1366') OR (os='Linux' AND screen='1280x1280'),'likely_automation',(os LIKE 'Windows%' AND screen IN ('1280x720','800x600')) OR ((os LIKE 'Windows%' OR os IN ('Mac OS','Linux')) AND toInt32OrZero(splitByChar('x',screen)[1]) BETWEEN 1 AND 499),'uncertain','likely_person')

PEOPLE (used for sources, landings, referred visits; does not drop desktop screens under 500 wide):
AND NOT ((os LIKE 'Windows%' AND screen IN ('1280x1200','1280x720','800x600')) OR (os='Mac OS' AND screen='1366x1366') OR (os='Linux' AND screen='1280x1280'))

CURRENT: hostname='awesome.video' AND created_at >= '2026-12-05 00:00:00' AND created_at < '2027-01-02 00:00:00' AND NOT (toDate(created_at) BETWEEN '2026-12-12' AND '2026-12-18')
PREVIOUS: hostname='awesome.video' AND created_at >= '2026-11-07 00:00:00' AND created_at < '2026-12-05 00:00:00' AND NOT (toDate(created_at) BETWEEN '2026-11-14' AND '2026-11-20')

## Visits and targets, by AUD and period
WITH b AS (SELECT visit_id, created_at, event_type, event_name, url_path, AUD AS aud, event_name IN ('resource_next_step_clicked','related_resource_opened','related_category_opened') AND event_id NOT IN (SELECT event_id FROM event_data WHERE data_key='surface' AND string_value='tag_single_result') AS act FROM website_event WHERE CURRENT or PREVIOUS), v AS (SELECT aud, visit_id, argMinIf(url_path,created_at,event_type=1) AS first_path, countIf(event_type=1) AS pages, uniqExactIf(url_path,event_type=1) AS paths, countIf(event_name='resource_viewed') AS seen_n, minIf(created_at,event_name='resource_viewed') AS seen_at, countIf(act) AS acts, maxIf(created_at,act) AS last_act, countIf(event_name='site_error') AS errs, countIf(event_name='search_performed') AS searches, countIf(event_name='resource_link_opened') AS opens FROM b GROUP BY aud, visit_id) SELECT aud, count(), sum(pages), countIf(first_path='/'), countIf(first_path='/' AND pages=1), countIf(first_path='/' AND paths=1), countIf(seen_n>0), countIf(seen_n>0 AND acts>0 AND last_act>=seen_at), countIf(errs>0), countIf(searches>0), countIf(opens>0) FROM v GROUP BY aud

## Referred visits (run once for CURRENT, once for PREVIOUS)
WITH v AS (SELECT visit_id, argMinIf(referrer_domain,created_at,event_type=1) AS ref, argMinIf(url_path,created_at,event_type=1) AS first_path, countIf(event_type=1) AS pages, countIf(event_name='resource_viewed') AS seen_n, countIf(event_name IN ('resource_next_step_clicked','related_category_opened','related_resource_opened')) AS acts, countIf(event_name='site_error') AS errs, countIf(event_name='resource_link_opened') AS opens FROM website_event WHERE CURRENT PEOPLE GROUP BY visit_id HAVING ref != '' AND ref != 'awesome.video') SELECT count() AS visits, countIf(first_path='/') AS home_visits, countIf(first_path='/' AND pages=1) AS home_one_view, countIf(seen_n>0) AS resource_visits, countIf(seen_n>0 AND acts>0) AS went_on, countIf(seen_n>0 AND opens>0) AS resource_opened_link, countIf(errs>0) AS error_visits FROM v

## Speed by page type
Q1 of phase1/F/findings.md with quantiles 0.5 and 0.75, grouped by metric, page_type and AUD. The before/after table splits at 2026-12-27 02:31:00, leaves out only likely_automation, and adds countIf(value > 0.1).

## Errors, missing pages, search
Q3, page_not_found and search queries of phase1/F/findings.md with AUD added to the grouping. Errors and missing pages keep the outage week; search leaves it out and covers all audiences.

## Sources and landings (CURRENT PEOPLE)
WITH v AS (SELECT visit_id, argMinIf(referrer_domain,created_at,event_type=1) AS ref, argMinIf(url_path,created_at,event_type=1) AS landing, countIf(event_type=1) AS pages, countIf(event_name='resource_link_opened') AS opens, countIf(event_name='search_performed') AS searches FROM website_event WHERE CURRENT PEOPLE GROUP BY visit_id) SELECT ref (or if(landing='/','home',splitByChar('/',landing)[2])), count(), countIf(pages=1), countIf(opens>0), countIf(searches>0) FROM v GROUP BY 1 ORDER BY 2 DESC LIMIT 20
