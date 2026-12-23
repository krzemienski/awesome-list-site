# Resource kinds

Every resource has a stored `kind`, which drives the kind strip on the home
page: Tools & SDKs, Libraries, Standards, Events, Protocols, Guides and Other.
The seven chips add up to the catalog total. Labels come from
`shared/resourceKinds-core.ts`.

## How a kind is decided

`shared/resourceKindClassifier.ts` (word lists in `shared/resourceKindRules.ts`)
is deterministic. It reads the resource's
category / subcategory / sub-subcategory, URL host and path, title,
description and tags. The first rule that matches wins:

1. **Events.** The resource itself is a conference, meetup, summit or community
   gathering, judged by its title, host or events branch. A recorded talk, a
   podcast or a forum is not an event just because it is filed under Community &
   Events.
2. **Software hosting.** GitHub, GitLab, npm, PyPI, crates, app stores and
   similar hosts are software. The resource is a **library** when its title,
   description or tags say SDK / library / framework / bindings / module /
   plugin or it sits under a library branch. Otherwise it is a **tool**.
3. **Specifications.** Spec hosts (IETF, ITU, ISO, W3C, SMPTE, …) and spec
   identifiers (RFC 1234, ISO/IEC 23009, SMPTE ST 2110, …) are **protocols**
   when filed under a protocols branch, and **standards** otherwise. The page
   of one published standard (iso.org/standard, itu.int/rec) is never software.
4. **Guides.** Blog posts, papers, recorded talks, webinars, podcasts, courses
   and tutorials are `guides`, whatever branch they are filed under.
5. **Taxonomy defaults.** Standards and protocols branches give their kind.
   Tool branches (encoders, players, servers, analysis, …) give a tool or a
   library, using the same wording split as rule 2.
6. **Nothing matched.** `other`.

Expected misses: a few articles on unusual hosts end up as tools, a few
standards bodies' tools end up as standards, and taxonomy misfilings carry
through (for example CinePaint filed under Standards & Industry). Programs described
as open source, such as GIMP, are recognised there as tools. Admins can
correct these one at a time.

## Where it is set

- **New resources.** `createResource` classifies any resource created without
  a kind. That covers member submissions, admin create, GitHub import, the
  research approval insert and seeding.
- **AI enrichment.** Enrichment classifies a resource only when its kind is
  still empty. It never replaces a stored kind.
- **Start-up refresh.** On every server start, background initialization runs
  the rules again over every resource whose kind was chosen automatically,
  corrects the ones that changed and logs how many moved. A kind an admin
  chose (the latest audit entry naming a kind says so) is never touched.
  `updatedAt` is left alone and a second run changes nothing.
- **Read-time fallback.** If a row somehow has no kind, the API still resolves
  one from tags and the config mappings (`shared/resourceKinds.ts`,
  `resource_kinds` in `awesome-list.config.yaml`). This fallback is no longer
  the normal path.

## Correcting a kind (admins)

Go to **Admin → Resources** and edit the resource. Choose the right kind under
**Kind**. It saves straight away, is recorded in the audit log, and the home
counts update once the catalog cache refreshes.

- Choose **Automatic — X** to throw away a manual choice and store the
  classifier's current answer X again. The audit row says "reset to
  automatic".
- Editing title, URL or category later does **not** reclassify a stored kind.
  To re-run the classifier after a big edit, pick Automatic.
- The admin form shows Automatic whenever the stored kind matches what the
  classifier would choose, so "Automatic" and a manual pick of the same kind
  look the same.

## Counts (2026-12-22)

| | tools | libraries | standards | events | protocols | guides | other |
|---|---|---|---|---|---|---|---|
| Development (1,816 approved) | 910 | 343 | 109 | 36 | 18 | 367 | 33 |
| Production preview (4,229 approved, read from the public API) | 2,132 | 846 | 219 | 63 | 35 | 866 | 68 |
