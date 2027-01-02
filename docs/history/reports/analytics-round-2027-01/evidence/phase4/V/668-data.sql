WITH pick AS (SELECT id, row_number() OVER (ORDER BY id) AS n FROM resources
  WHERE status = 'approved' AND category = (SELECT category FROM resources WHERE status = 'approved' GROUP BY category ORDER BY count(*), category LIMIT 1) ORDER BY id LIMIT 10),
data(n, title, description) AS (VALUES
  (1, 'Plain text control line for the export check', 'Only plain ASCII words here, so both builds must print this line the same way.'),
  (2, 'Tomáš Novák player guide', 'Written by Tomáš.'),
  (3, 'Łukasz encoder notes', 'Łukasz explains the ladder.'),
  (4, 'Žižek on streaming', 'A talk by Žižek.'),
  (5, 'The producer’s handbook', 'It’s the producer’s view.'),
  (6, 'Encoding – packaging basics', 'Pages 10–20 cover packaging.'),
  (7, 'HLS → DASH converter', 'Input → output.'),
  (8, '🇺🇸 Regional CDN report', 'Measured in the 🇺🇸 and elsewhere.'),
  (9, '動画配信入門ガイド', 'A Japanese title above, English here.'))
UPDATE resources r SET title = d.title, description = d.description FROM pick p JOIN data d ON d.n = p.n WHERE r.id = p.id
RETURNING r.id, r.category, r.title, r.url;
