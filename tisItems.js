// TIS brand automation items (Triton range). Prices in ₹, as shown in the store.
// `id` is unique and safe to use as a key. `itemcode` is the store's own code line,
// and is NOT always unique (both 8 module / 10 button panels share one).
// Photos live in /public/tis/<id>.png

export const TIS_BRAND = "TIS";

export const TIS_CATEGORIES = [
  { key: "panel", label: "Touch panels" },
  { key: "module", label: "Modules & power" },
  { key: "socket", label: "Sockets & switches" },
  { key: "cover", label: "Cover frames" },
  { key: "glass", label: "Extra glass" },
  { key: "kit", label: "Demo kit" },
];

const item = (id, category, name, itemcode, price, description = "") => ({
  id, brand: TIS_BRAND, category, name, itemcode, price, description, image: `/tis/${id}.png`,
});

export const TIS_ITEMS = [
  // Touch panels
  item("triton-2m-4touch-relay", "panel", "Triton 2 Module 4 Touch with 4 Relay (Venera)", "Triton 2 Module 4 touch with 4 Relay (venera)", 12250, "4 touch with 4 relay, programmable buttons"),
  item("panel-4m-8b", "panel", "Triton 4 Module 8 Button Front End Touch Panel", "Triton 4 Module 8 button Soc Front End Touch Panel Only", 11550, "Front end touch panel only"),
  item("panel-6m-8b-socket", "panel", "Triton 6 Module 8 Button Front End Touch Panel with Socket", "Triton 6 Module 8 button Front End Touch Panel Only", 11900, "Front end touch panel only"),
  item("panel-6m-10b", "panel", "Triton 6 Module 10 Button Front End Touch Panel", "Triton 6 Module 10 button Soc Front End Touch Panel", 13450, "Front end touch panel only"),
  item("panel-8m-10b", "panel", "Triton 8 Module 10 Button Front End Touch Panel", "Triton 8 Module 10 button Front End Touch Panel Only", 14250, "Front end touch panel only"),
  item("panel-8m-10b-socket", "panel", "Triton 8 Module 10 Button Front End Touch Panel with Socket", "Triton 8 Module 10 button Front End Touch Panel Only", 14200, "Front end touch panel only"),

  // Modules & power
  item("backend-type-1", "module", "Triton Backend Module Type 1", "Triton Back End Module Type-1", 8400, "Back end module for 8 button panels"),
  item("backend-type-2", "module", "Triton Backend Module Type 2", "Triton Back End Module - Type 2", 10650, "Back end module, compatible with ACM 4Z"),
  item("power-supply", "module", "Triton Power Supply Only", "Triton Power Supply - Only", 3990, "Power supply only, compatible with all Triton"),
  item("acm-4z-12v", "module", "Triton ACM 4Z 12V", "Triton Acm- 4z-12v", 6950, "4 dry contact and 12V output"),

  // Sockets & switches
  item("triton-socket", "socket", "Triton Socket", "trt soc uni", 590, "Universal socket"),
  item("triton-socket-usb", "socket", "Triton Socket USB", "trt usb soc", 1925, "Universal socket"),
  item("triton-socket-usb-grey", "socket", "Triton Socket USB Grey", "Triton Socket Usb grey", 2175),
  item("triton-3-rocker", "socket", "Triton/Sol 3 Rocker", "Triton/Sol 3 Rocker", 750),

  // Cover frames
  item("cover-2m-glass", "cover", "Triton 2M Cover Glass", "sol-2m-gls", 910),
  item("cover-4m-glass", "cover", "Triton 4M Cover Glass", "sol-4m-gls", 1820),
  item("cover-2m-brushed-grey", "cover", "Triton 2M Cover Brushed Grey", "sol-gry", 931),
  item("cover-4m-brushed-grey", "cover", "Triton 4M Cover Brushed Grey", "sol-4m-gry", 1890),
  item("cover-2m-leather", "cover", "Triton 2M Cover Leather", "Triton Cover 2m Leather", 1680),
  item("cover-4m-leather", "cover", "Triton 4M Cover Leather", "sol-4m-lth", 3360),
  item("cover-2m-versace", "cover", "Triton 2M Cover Versace", "sol-2m-ver", 3160),
  item("cover-4m-versace", "cover", "Triton 4M Cover Versace", "sol-4m-ver", 6300),

  // Extra glass
  item("extra-glass-4m", "glass", "Triton Extra Glass with Frame 4 Module", "Triton Extra Glass With Frame 2 Module /4 Module", 1812, "2 module / 4 module"),
  item("extra-glass-6m", "glass", "Triton Extra Glass with Frame 6 Module", "Triton Extra Glass With Frame 6 Module /8 Module", 2175, "6 module / 8 module"),
  item("extra-glass-8m-socket", "glass", "Triton Extra Glass with Frame 8 Module with Socket", "Triton Extra Glass With Frame 8 Module with socket", 2537),

  // Demo kit
  item("demo-kit", "kit", "TIS Triton Demo Kit", "TIS Triton Demo Kit", 49900, "Includes 1 × Triton 2 Module 4 Touch Panel and more"),
];
