export type EthiopianCrop = {
  id: string;
  name: string;
  group: "Cereals" | "Pulses" | "Oilseeds" | "Vegetables" | "Roots & tubers" | "Cash & stimulant crops" | "Fruits";
  regions: ("Amhara" | "Oromia" | "Nationwide")[];
  classifier: "baseline" | "not-yet-supported";
};

export const ETHIOPIAN_CROPS: EthiopianCrop[] = [
  { id: "teff", name: "Teff", group: "Cereals", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "wheat", name: "Wheat (bread / durum)", group: "Cereals", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "barley", name: "Barley (food / malt)", group: "Cereals", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "maize", name: "Maize", group: "Cereals", regions: ["Amhara", "Oromia"], classifier: "baseline" },
  { id: "sorghum", name: "Sorghum", group: "Cereals", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "finger-millet", name: "Finger millet", group: "Cereals", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "rice", name: "Rice", group: "Cereals", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },

  { id: "faba-bean", name: "Faba bean", group: "Pulses", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "field-pea", name: "Field pea", group: "Pulses", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "chickpea", name: "Chickpea", group: "Pulses", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "lentil", name: "Lentil", group: "Pulses", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "haricot-bean", name: "Haricot bean", group: "Pulses", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "soybean", name: "Soybean", group: "Pulses", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },

  { id: "sesame", name: "Sesame", group: "Oilseeds", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "niger-seed", name: "Niger seed (noug)", group: "Oilseeds", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "linseed", name: "Linseed", group: "Oilseeds", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "sunflower", name: "Sunflower", group: "Oilseeds", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "rapeseed", name: "Rapeseed", group: "Oilseeds", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "groundnut", name: "Groundnut", group: "Oilseeds", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },

  { id: "tomato", name: "Tomato", group: "Vegetables", regions: ["Nationwide"], classifier: "baseline" },
  { id: "onion", name: "Onion", group: "Vegetables", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "garlic", name: "Garlic", group: "Vegetables", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "red-pepper", name: "Red pepper", group: "Vegetables", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "ethiopian-kale", name: "Ethiopian kale (gomen)", group: "Vegetables", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "cabbage", name: "Cabbage", group: "Vegetables", regions: ["Nationwide"], classifier: "not-yet-supported" },

  { id: "potato", name: "Potato", group: "Roots & tubers", regions: ["Amhara", "Oromia"], classifier: "baseline" },
  { id: "sweet-potato", name: "Sweet potato", group: "Roots & tubers", regions: ["Oromia"], classifier: "not-yet-supported" },
  { id: "enset", name: "Enset", group: "Roots & tubers", regions: ["Oromia"], classifier: "not-yet-supported" },

  { id: "coffee", name: "Coffee", group: "Cash & stimulant crops", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "chat", name: "Chat", group: "Cash & stimulant crops", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "sugarcane", name: "Sugarcane", group: "Cash & stimulant crops", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "ginger", name: "Ginger", group: "Cash & stimulant crops", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },

  { id: "banana", name: "Banana", group: "Fruits", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "avocado", name: "Avocado", group: "Fruits", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "mango", name: "Mango", group: "Fruits", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
  { id: "orange", name: "Orange", group: "Fruits", regions: ["Amhara", "Oromia"], classifier: "baseline" },
  { id: "papaya", name: "Papaya", group: "Fruits", regions: ["Amhara", "Oromia"], classifier: "not-yet-supported" },
];

export const ETHIOPIAN_CROP_OPTIONS = ETHIOPIAN_CROPS.map((crop) => crop.name);
