// The Export page's editable content: the blocks Admin > Website Content >
// Export shows, and what the page and the homepage's export map render until
// the admin saves them. Same approach as lib/contactContent.js: the layout is
// bespoke, so the set of blocks is fixed, and the defaults live here so a
// database that has never been saved in this shape still renders (and shows
// the admin every block to edit). Saving writes the rows; from then on the
// database wins.
const { parseSectionConfig } = require("./sectionTypes");

const EXPORT_SECTIONS = [
  {
    key: "hero",
    type: "imageText",
    title: "Animal Health, Delivered Worldwide",
    body: "Provet products reach farms, hatcheries and clinics well beyond home. Explore the regions and countries we distribute to.",
    image: "https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=2000&q=80",
    hint: "The Export page banner: the heading, the line under it and the full-width banner photo. The country total beside the intro is counted from the regions below.",
    hideConfig: true,
  },
  {
    key: "intro",
    type: "imageText",
    title: "Connecting Global Markets with Quality Animal Healthcare",
    body: [
      "At Provet Pharma Private Limited, we are committed to delivering innovative, reliable and quality-driven animal healthcare solutions to international markets.",
      "With a strong foundation in animal healthcare and extensive export experience, we serve customers across multiple international markets, supporting the Poultry, Swine, Cattle and Aquaculture industries.",
      "Our export business is built on three core pillars: Quality, Innovation and Partnership. We work closely with distributors, importers, feed manufacturers and industry partners to provide products and solutions that address the evolving needs of the global animal health and nutrition industry.",
      "From India to the world, Provet Pharma is committed to building lasting partnerships and contributing to a healthier, more productive and sustainable livestock industry.",
    ].join("\n\n"),
    image: "/content/hero/01-poultry-house.jpg",
    config: { photos: { second: "/content/hero/05-farm-animals.jpg" } },
    photos: [{ key: "second", label: "Second photo (the round one)" }],
    hint: "The introduction: a heading, text (blank lines start a new paragraph) and two photos. Image is the large one. With three or more paragraphs, the last is highlighted.",
    hideConfig: true,
  },
  {
    key: "presence",
    type: "imageText",
    title: "12+ Countries. Diverse Markets. One Commitment to Quality.",
    body: [
      "Provet Pharma has established an international business presence across 12+ countries, serving diverse markets through a growing network of distribution and business partners.",
      "We continuously explore new geographical markets and strategic partnerships to make quality animal healthcare solutions accessible to customers worldwide.",
      "Our focus is not just on expanding our reach, but on building sustainable business relationships based on trust, consistency and mutual growth.",
    ].join("\n\n"),
    image: "/content/resources/trial-reports-banner.jpg",
    config: { photos: {} },
    hint: "Our Global Presence, above the map: a heading, text (blank lines start a new paragraph) and the photo beside them.",
    hideConfig: true,
  },
  {
    key: "reach",
    type: "cards",
    title: "Our Global Reach",
    body: [
      "12+: Countries Served",
      "4: Key Animal Healthcare Segments",
      "Growing: International Partner Network",
    ].join("\n"),
    hint: "The figures under Our Global Presence, one per row as \"Figure: what it counts\".",
    hideConfig: true,
  },
  {
    key: "regions",
    type: "cards",
    bodyFormat: "regions",
    title: "Where We Export",
    // Each row is "Region: Country, Country, ...".
    body: [
      "South Asia: India, Sri Lanka, Bangladesh, Nepal",
      "Southeast Asia: Vietnam, Thailand, Indonesia, Philippines, Malaysia",
      "Middle East & Africa: UAE, Saudi Arabia, Egypt, Kenya, Nigeria",
      "Americas: Ecuador, Peru, Mexico, Brazil",
    ].join("\n"),
    hint: "The countries shown on the world map on the Export page. One row per region; list its countries separated by commas. The title is the heading over the map; the totals are counted from the rows.",
    hideConfig: true,
  },
  {
    key: "highlights",
    type: "cards",
    title: "The Strength Behind Our Global Reach",
    body: [
      "Quality-Driven Manufacturing: Strong emphasis on product quality, consistency, and manufacturing standards to meet international customer expectations.",
      "Regulatory Compliance: Provet's team works closely with regulatory authorities and international business partners to facilitate product registrations, documentation and market approvals across global markets. We ensure timely regulatory support, compliance with country-specific requirements and seamless coordination to strengthen our international market presence.",
      "Stringent Quality Control: We maintain stringent Quality Control processes to ensure that every product meets defined quality specifications, efficacy, safety requirements, and consistency standards. Through systematic testing, inspection and monitoring at every critical stage, we strive to deliver reliable, high-quality animal healthcare solutions to our customers worldwide.",
      "International Market Experience: Understanding diverse market requirements and delivering solutions aligned with international customer needs.",
      "Diverse Product Portfolio: Comprehensive animal healthcare and nutritional solutions across Poultry, Swine, Cattle and Aquaculture.",
      "Strong Business Partnerships: Building enduring relationships with international distributors, importers and industry stakeholders.",
    ].join("\n"),
    config: { photos: { main: "/content/resources/technical-articles-banner.jpg" } },
    photos: [{ key: "main", label: "Photo beside the list" }],
    hint: "Our Strengths: one row per point, shown as a list that opens one point at a time.",
    hideConfig: true,
  },
  {
    key: "segments",
    type: "cards",
    title: "Animal Healthcare Solutions Across Species",
    body: [
      "Poultry: Innovative health and nutritional solutions supporting flock health, feed efficiency and production performance.",
      "Swine: Targeted solutions to support swine health, nutritional efficiency and farm productivity.",
      "Cattle: Supporting livestock health, nutrition and productivity in Dairy and Beef Farming.",
      "Aquaculture: Delivering specialised solutions for aquatic animal health, nutrition and sustainable aquaculture practices.",
    ].join("\n"),
    config: {
      gallery: {
        Poultry: ["/content/hero/06-broiler-hens.jpg"],
        Cattle: ["/content/hero/02-dairy-cows.jpg"],
        Aquaculture: ["/content/hero/03-shrimp.jpg"],
      },
    },
    rowPhotos: true,
    hint: "Our International Product Segments: one tall panel per species. The first photo of each row fills its panel; a row without one shows a colour and an icon.",
    hideConfig: true,
  },
  {
    key: "partners",
    type: "imageText",
    title: "Building Partnerships Beyond Borders",
    body: [
      "At Provet, international business goes beyond delivering products. It is about fostering trust, understanding market needs and creating opportunities for shared growth.",
      "We collaborate with:",
      "- International importers and distributors\n- Feed manufacturers and feed millers\n- Poultry, livestock and aquaculture integrators\n- Veterinary consultants, nutritionists and industry professionals\n- Strategic business partners",
      "We aim to understand the unique requirements of every market and work collaboratively with our partners to develop sustainable business opportunities.",
    ].join("\n\n"),
    image: "",
    hint: "Partnerships: text (blank lines start a new paragraph). Lines starting with \"- \" become the list of who we work with.",
    hideConfig: true,
  },
  {
    key: "connect",
    type: "imageText",
    title: "Partner with Provet for Global Animal Healthcare Solutions.",
    body: [
      "Looking for a dependable animal healthcare partner or interested in introducing Provet's solutions to your market?",
      "Let's connect and explore opportunities for mutual growth.",
    ].join("\n"),
    image: "",
    hint: "The closing panel with the contact button.",
    hideConfig: true,
  },
  {
    key: "distributors",
    type: "cards",
    bodyFormat: "distributors",
    title: "Distributor contacts",
    // One row per country: "Country: Name | Address | Phone | Email". These
    // are placeholders - replace each with the real distributor's details. The
    // trailing line break keeps a single row from being split on its pipes.
    body:
      [
        "India",
        "Sri Lanka",
        "Bangladesh",
        "Nepal",
        "Vietnam",
        "Thailand",
        "Indonesia",
        "Philippines",
        "Malaysia",
        "UAE",
        "Saudi Arabia",
        "Egypt",
        "Kenya",
        "Nigeria",
        "Ecuador",
        "Peru",
        "Mexico",
        "Brazil",
      ]
        .map((country) => `${country}: Distributor Name | Street Address, City | +00 000 000 0000 | name@example.com`)
        .join("\n") + "\n",
    hint: "Not shown on the website at present: the Export page displays only the map. One row per country with the distributor's name, address, phone and email.",
    hideConfig: true,
  },
];

const EXPORT_KEYS = EXPORT_SECTIONS.map((s) => s.key);

function withExportDefaults(sections = []) {
  const byKey = new Map(sections.map((s) => [s.key, s]));
  return EXPORT_SECTIONS.map(({ hint, hideConfig, bodyFormat: _format, photos: _photos, rowPhotos: _rows, ...fallback }) => {
    const saved = byKey.get(fallback.key);
    const section = saved || { ...fallback, isVisible: true };
    const config = parseSectionConfig(fallback.type, section.config);
    let { image } = section;
    // A block saved before it had photos starts with the built-in ones. Once
    // saved with them, what the admin removes stays removed.
    for (const name of ["photos", "gallery"]) {
      if (!fallback.config?.[name] || config[name]) continue;
      config[name] = fallback.config[name];
      image = image || fallback.image;
    }
    return { ...section, type: fallback.type, image, config };
  });
}

module.exports = { EXPORT_SECTIONS, EXPORT_KEYS, withExportDefaults };
