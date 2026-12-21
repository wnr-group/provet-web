// Gives a cut-out pack photograph its depth. The front of the pack is a grid of
// points over the picture; how far each stands forward follows from the pack's
// outline and its shape. The picture is projected straight onto it, so from the
// front the label is exactly the photograph.

// "round": bottles, jars and buckets - every level of the outline is a circle.
// "block": jerrycans and drums - flat faces with rounded edges.
// "pouch": bags and sachets - a shallow, soft pillow. The default.
const SHAPES = {
  block: { depth: 0.27, bevel: 0.13 },
  pouch: { depth: 0.13, bevel: 0.24 },
};

const OVERRIDES = [
  [/rhodobac-1\./, "round"],
  [/rhodobac-[23]\./, "block"],
  [/aquabac/, "round"],
];

export const packShape = (src) => OVERRIDES.find(([re]) => re.test(src))?.[1] ?? "pouch";

// Distance, in grid cells, from each inside cell to the nearest outside one.
function distanceToEdge(mask, cols, rows) {
  const far = cols + rows;
  const d = Float32Array.from(mask, (inside) => (inside ? far : 0));
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? 0 : d[y * cols + x]);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.41, at(x + 1, y - 1) + 1.41);
    }
  for (let y = rows - 1; y >= 0; y--)
    for (let x = cols - 1; x >= 0; x--) {
      const i = y * cols + x;
      if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.41, at(x - 1, y + 1) + 1.41);
    }
  return d;
}

function blur(z, mask, cols, rows) {
  const out = z.slice();
  for (let y = 1; y < rows - 1; y++)
    for (let x = 1; x < cols - 1; x++) {
      const i = y * cols + x;
      if (mask[i]) out[i] = (z[i] * 4 + (z[i - 1] + z[i + 1] + z[i - cols] + z[i + cols]) * 2 + z[i - cols - 1] + z[i - cols + 1] + z[i + cols - 1] + z[i + cols + 1]) / 16;
    }
  return out;
}

// Returns the positions, uvs and triangles of the pack, `height` units tall and
// standing on y = 0, plus its width.
export function buildPack(image, shape, height = 2) {
  const rows = 300;
  const cols = Math.max(80, Math.round((rows * image.naturalWidth) / image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, cols, rows);
  const alpha = ctx.getImageData(0, 0, cols, rows).data;
  const mask = Uint8Array.from({ length: cols * rows }, (_, i) => (alpha[i * 4 + 3] > 127 ? 1 : 0));

  let z = new Float32Array(cols * rows);
  if (shape === "round") {
    for (let y = 0; y < rows; y++) {
      let x = 0;
      while (x < cols) {
        if (!mask[y * cols + x]) {
          x++;
          continue;
        }
        let end = x;
        while (end + 1 < cols && mask[y * cols + end + 1]) end++;
        const a = x - 0.5;
        const b = end + 0.5;
        for (let i = x; i <= end; i++) z[y * cols + i] = Math.sqrt((i - a) * (b - i)) * 0.92;
        x = end + 1;
      }
    }
  } else {
    const { depth, bevel } = SHAPES[shape] ?? SHAPES.pouch;
    const dist = distanceToEdge(mask, cols, rows);
    z = z.map((_, i) => {
      const t = Math.min(dist[i] / (bevel * cols), 1);
      return depth * cols * Math.sqrt(1 - (1 - t) ** 2);
    });
  }
  for (let pass = 0; pass < 3; pass++) z = blur(z, mask, cols, rows);

  const cell = height / (rows - 1);
  const width = cell * (cols - 1);
  const count = cols * rows;
  const positions = new Float32Array(count * 6);
  const uvs = new Float32Array(count * 4);
  for (let side = 0; side < 2; side++)
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const v = side * count + i;
        positions.set([x * cell - width / 2, height - y * cell, (side ? -1 : 1) * z[i] * cell], v * 3);
        uvs.set([x / (cols - 1), 1 - y / (rows - 1)], v * 2);
      }

  const index = [];
  for (let y = 0; y < rows - 1; y++)
    for (let x = 0; x < cols - 1; x++) {
      const i = y * cols + x;
      if (!(mask[i] || mask[i + 1] || mask[i + cols] || mask[i + cols + 1])) continue;
      index.push(i, i + cols, i + 1, i + 1, i + cols, i + cols + 1);
      const j = count + i;
      index.push(j, j + 1, j + cols, j + 1, j + cols + 1, j + cols);
    }

  return { positions, uvs, index, width };
}
