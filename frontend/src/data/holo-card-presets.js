export const TEMPLATES = [
  { id: "trading", name: "Trading", about: "A collectible: framed art window, title row and a text panel." },
  { id: "fullart", name: "Full art", about: "Art to the edges with the type laid over it." },
  { id: "membership", name: "Membership", about: "A bank-card shape with a chip, a raised number and a hologram patch." },
  { id: "pricing", name: "Pricing", about: "A tier card: the price large, what you get listed under it." },
  { id: "ticket", name: "Ticket", about: "A wide pass with bitten notches, a perforated stub and a barcode." },
  { id: "badge", name: "Badge", about: "A lanyard pass with a real slot, a portrait window and an ID strip." },
];

/** The engine's index of each foil is its position here (uFoilA / uFoilB). */
export const FOILS = [
  { id: "spectrum", name: "Spectrum", about: "A ribbed diffraction foil: rainbow pillars that sweep with the tilt." },
  { id: "cosmos", name: "Cosmos", about: "A nebula in the film, with star layers floating at different depths." },
  { id: "radiant", name: "Radiant", about: "A diamond crosshatch; every cell flashes on its own diagonal." },
  { id: "ice", name: "Cracked Ice", about: "Hard shards, each with its own grating, flashing in and out." },
  { id: "chrome", name: "Chrome", about: "Liquid mirror metal reflecting the studio's softboxes." },
  { id: "gold", name: "Gold Leaf", about: "Crinkled warm leaf with hot, broken highlights." },
  { id: "prism", name: "Prism", about: "Faceted triangles that split the light into separate colours." },
  { id: "pearl", name: "Pearl", about: "A soft thin film: pastel, angle-led, with fine mica." },
  { id: "glitter", name: "Glitter", about: "A dense flake bed; each flake glints at its own angle." },
  { id: "disc", name: "Disc", about: "Circular grooves: the bow-tie rainbow of a compact disc." },
  { id: "silk", name: "Silk", about: "Slow liquid folds with an oil-film sheen." },
  { id: "guilloche", name: "Guilloche", about: "Banknote rosette lines, lit like a security hologram." },
];

export const foilIndex = (id) => FOILS.findIndex((f) => f.id === id);

export const ARTS = [
  { id: "eclipse", name: "Eclipse" },
  { id: "fox", name: "Fox" },
  { id: "orb", name: "Orb" },
  { id: "nebula", name: "Nebula" },
  { id: "dunes", name: "Dunes" },
  { id: "sigil", name: "Sigil" },
  { id: "aura", name: "Aura" },
  { id: "peaks", name: "Peaks" },
  { id: "monogram", name: "Monogram" },
  { id: "none", name: "Bare foil" },
];

export const FINISHES = ["foil", "ink", "emboss"];

/** The card's silhouette per template (long edge = 1; radius and thickness are knobs). */
export const shapeOf = (template, radius, thickness) => {
  const base = { radius, thickness };
  switch (template) {
    case "membership":
      return { ...base, width: 1, height: 0.63 };
    case "ticket":
      return { ...base, width: 1, height: 0.44, notch: { x: 0.24, radius: 0.026 } };
    case "badge":
      return { ...base, width: 0.72, height: 1, slot: { y: 0.445, width: 0.13, height: 0.03 } };
    default:
      return { ...base, width: 5 / 7, height: 1 };
  }
};

/** Whether two templates share a silhouette (no spin between them). */
export const sameSilhouette = (a, b) => {
  const sa = shapeOf(a, 0, 0);
  const sb = shapeOf(b, 0, 0);
  return (
    sa.width === sb.width &&
    sa.height === sb.height &&
    !sa.notch === !sb.notch &&
    !sa.slot === !sb.slot
  );
};
