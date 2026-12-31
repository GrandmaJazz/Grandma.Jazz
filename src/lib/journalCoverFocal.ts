/** Editorial crop coordinates for existing first-party cover photographs.
 * The same source remains intact in the article; only cover composition changes.
 * New stories default to centre until their cover is individually reviewed.
 */
export const journalCoverFocal: Record<string, { desktop: string; mobile: string; fit?: "contain" }> = {
  "made-together-collaborations-at-grandma-jazz": { desktop: "50% 44%", mobile: "50% 43%" }, // piano performance and guest
  "whats-on-at-grandma-jazz-live-sessions-and-saturday-quiz": { desktop: "50% 34%", mobile: "50% 34%" }, // both faces
  "ac-joy-the-people-behind-grandma-jazz": { desktop: "50% 39%", mobile: "50% 40%" }, // both faces and hats
  "why-tiny-desk-inspired-our-youtube-sessions": { desktop: "48% 40%", mobile: "48% 40%" }, // performer at decks
  "our-flood-fundraiser-what-a-small-caf-can-bring-together": { desktop: "42% 46%", mobile: "42% 46%" }, // person in floodwater
  "before-you-choose-a-flower-listen-to-your-body": { desktop: "50% 9%", mobile: "50% 8%" }, // poster heading and botanicals
  "the-grandma-jazz-family-one-shirt-many-journeys": { desktop: "50% 79%", mobile: "50% 80%" }, // family shirt and wearer
  "let-it-rain-a-slow-afternoon-at-grandma-jazz": { desktop: "50% 37%", mobile: "50% 37%" }, // warm lamp and chair
  "take-grandma-jazz-home-our-spotify-playlists": { desktop: "50% 50%", mobile: "50% 50%", fit: "contain" }, // complete album grid
  "our-first-garments-donation-11300-for-phukets-elderly": { desktop: "50% 48%", mobile: "50% 48%" }, // hands meeting
  "cannabis-tourism-in-phuket-how-to-spend-a-slow-weekend": { desktop: "50% 68%", mobile: "50% 69%" }, // cafe building instead of hillside above roof
  "a-locals-guide-to-kamala-what-to-do-around-grandma-jazz": { desktop: "50% 57%", mobile: "50% 57%" }, // sunset and Kamala hills
  "is-cannabis-legal-in-phuket-an-honest-2026-guide": { desktop: "35% 51%", mobile: "35% 51%" }, // counter jars and labels
  "a-room-that-listens": { desktop: "50% 53%", mobile: "50% 54%" }, // piano and room
  "how-to-run-a-plastic-free-dispensary": { desktop: "50% 81%", mobile: "50% 82%" }, // bamboo, tin and branded cloth
  "coffee-cake-and-no-alcohol-at-all": { desktop: "50% 63%", mobile: "50% 64%" }, // coffee pour and cake
  "sessions-with-grandma": { desktop: "48% 40%", mobile: "48% 40%" }, // performer at decks
  "a-legacy-continued-our-story-in-skunk": { desktop: "50% 49%", mobile: "50% 50%" }, // pianist, instrument and hat
  "how-we-help-you-choose": { desktop: "58% 41%", mobile: "58% 41%" }, // people talking
  "visiting-grandma-jazz-a-guide-to-finding-us": { desktop: "52% 25%", mobile: "52% 25%" }, // cafe sign behind foliage
  "the-quiet-revolution-of-grandma-jazz": { desktop: "50% 46%", mobile: "50% 46%" }, // conversation by window
  "high-times-named-us-the-worlds-first-plastic-free-dispensary": { desktop: "53% 65%", mobile: "53% 65%" }, // lit cafe entrance
  "why-grandma-jazz-exists-a-quiet-caf-built-on-care-community-and-inclusion": { desktop: "22% 63%", mobile: "22% 63%" }, // Grandma Jazz sign and entrance
  "garments-why-wearing-second-hand-clothing-still-makes-sense": { desktop: "45% 50%", mobile: "45% 50%" }, // ornate garment fabric
  "a-plastic-free-cannabis-caf-how-grandma-jazz-chose-reuse-over-convenience": { desktop: "50% 44%", mobile: "50% 44%" }, // bamboo holder
};
