# Brenton native reading preview

The English reading text comes from [eBible eng-Brenton USFM](https://ebible.org/Scriptures/eng-Brenton_usfm.zip).
See the [source checkpoint](BRENTON_RESEARCH_CHECKPOINT.md) for the archive digest,
publisher attribution, public domain statement and acquisition date.

Place the exact archive at build/cache/brenton-research/eng-Brenton_usfm.zip.
From the repository root run python build/import-brenton.py to regenerate,
python build/import-brenton.py --check to compare bytes, and node build/test-brenton.mjs
to exercise the reader with jsdom after installing project dependencies.

The importer preserves the order of the 53 numbered files, 1,117 chapters and
29,005 numbered entries. Unnumbered paragraphs are separate. Added words remain
in plain text. Formatting, notes, cross references and seven editorial files
(including the Jeremiah table) are excluded. Proverbs 30:1 contains only a note,
shown separately in the reader. Ezra 11–23 and Nehemiah are retained under
their own source headings. Search counts can include overlapping material.

## Genesis 1–50 bilingual pilot

These are proposed study groups awaiting human review. They do not modify
Canon correspondence. The reader checks the expected chapter lengths and
ordered labels before pairing. This structural check cannot establish meaning.

- Swete 3:1 contains the naked couple and the serpent. Brenton divides these
  between 2:25 and 3:1. Swete 6:1 likewise joins Noah at five hundred years
  and the multiplication of humanity (Brenton 5:32 and 6:1). Each complete
  boundary group appears in both chapters. Search indexes each native
  reference only in its own chapter.
- Swete 8:3–4 covers the receding water and the ark resting on Ararat
  (Brenton 8:3). Swete 8:5 covers the next decrease and the mountain tops
  (Brenton 8:4–5). The retained Greek breaks off at 8:22 and resumes partway
  through 9:1. The reader does not supply missing text.
- Swete 15:18 includes the covenant and the list of peoples in Brenton 15:18–21.
- Remaining same-label pairs are provisional. Individual editions remain
  available beyond the pilot. No printed-edition collation is claimed.

## Genesis 16–50

- Swete 16:15, 36:42, 37:35 and 45:27 include material from the following
  Brenton verse. The reader keeps those English entries together.
- Shared groups cover 30:9–10 (Zelpha), 45:5–6 (preserving life),
  46:12–13 (sons of Phares), 47:4–5 (Pharaoh) and 50:12–13 (burial).
- Brenton 31:50a stands alone. Both editions lack label 51. The oath and
  sacrifice span 53–54. Swete 31:55 and 32:1 cover Brenton 32:1–2.
  Swete 32:2–32 then follows Brenton 32:3–33.
- Swete 35:21 corresponds provisionally to Brenton 35:22, and Swete 35:22
  to the following unnumbered paragraph. No label 21 is supplied in English.
- Possible truncations at 29:20, 42:13, 45:4 and 50:1 remain visible.
  These checks are selective. They do not certify every same-label pair.

## Exodus 1–40

Bilingual search covers the selected book. Cross-boundary groups appear in
both chapters but each text is indexed under its native reference.

- The frog warning (Swete 8:1–4) begins at Brenton 7:26–29. The livestock
  theft law (Swete 22:1) appears at Brenton 21:37. Subsequent offsets are
  four verses and one verse respectively through those chapters.
- Brenton 4:26 and 25:5a have no proposed counterpart. Source labels 28:29a
  and 35:12a are preserved. No missing verse numbers are supplied.
- Greek closing units include Brenton 17:12–16, 24:12–18, 25:39–40 and
  29:45–46. Further groups cover dew and manna (16), lampstand details
  (25), priestly vestments (28 and 36), furnishings (31), the calf (32),
  offerings and garments (35), and the altar and anointing (40).
- The Greek digital source sometimes breaks off or contains only a numeral,
  especially 20:1. Notices are selective. Same-label proposals still require
  textual review. The tests compare the rendered labels and text in source
  order, not the equivalence of the two editions.

## Leviticus 1–27

Swete 6:1–7 covers Brenton 5:20–26 (restitution), 6:8–30 covers
Brenton 6:1–23 (offerings), and 6:31–40 covers Brenton 7:1–10.
Swete 7:1–26 follows Brenton 7:11–36. Swete 7:27 includes both the
summary and Sinai closing in Brenton 7:37–38. The reader repeats
crossings in adjacent chapters but search indexes native labels once.

Other proposed groups retain the opening address in 1:1–2, the ephod
and breastpiece in 8:7–8, and the ram and ordination in 8:18–30.
Swete 8:24–29 follows Brenton 8:23–28 until the anointing in Swete
8:30 covers Brenton 8:29–30. The reader groups 19:30–31 (repetition
in the Greek) and 26:34–35 (the land resting). Apparent Greek gaps
include 1:4 and 27:5. No missing wording has been supplied.
These proposals await human review, including the same-label pairs.
## Numbers 1–36

The proposed reading groups preserve each edition's order. Swete 6 places
27 before 24–26, so the blessing is shown as one group. In chapter 10 the
departure, rest and cloud appear in the same sequence but carry labels
35, 36, 34 in Swete and 34, 35, 36 in Brenton.

The departure from Aseroth links Brenton 12:16 and Swete 13:1. Swete
16:36–50 covers Brenton 17:1–15. Both crossings appear in both chapters.
Swete 17:1 and 19:1 contain only Roman numerals. No Greek text is supplied
to fill gaps. The ending of 33:56 appears incomplete.

Swete 21:19–20 is grouped with Brenton 21:19 and Swete 21:22 with
Brenton 21:21–22. The unnumbered Balaam paragraph remains after Brenton
24:15. Chapter 27 groups the daughters' petition, the ruling and Joshua's
commissioning. Swete 30:16 includes the closing wording in Brenton 30:17.
These proposals and same-label rows await human textual review.
## Deuteronomy 1–34

The proposed reading groups keep the names of Hermon together in 3:8–9,
preserve the opposite order of the commandments in 5:17–18, and group
the introduction to the Shema in 6:3–4. Swete 12:32 corresponds to
Brenton 13:1 and Swete 22:30 to Brenton 23:1. Both crossings are
accessible from either native chapter. Brenton skips label 14 in chapter
14, so Swete 14:14–28 follows Brenton 14:15–29.

Swete closing entries 16:21, 18:19, 21:21 and 31:29 include material
divided over Brenton 16:21–22, 18:19–22, 21:21–23 and 31:29–30.
Swete 23 lacks labels 2 and 12. Brenton 23:3 and 23:13 are left
unpaired, as is Brenton 25:16. The closing charge about Amalek is
in Swete 25:18. The empty 25:19 marker is retained in that group.
The Greek opening at 32:1 appears incomplete.

All 187 chapters are available for bilingual study. Automated checks
cover source preservation and selected navigation and grouping cases.
The proposed correspondences still require human textual review.
