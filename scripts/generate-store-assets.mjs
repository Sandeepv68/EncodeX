import { app, nativeImage } from 'electron';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'assets', 'icons', 'Assets.xcassets', 'AppIcon.appiconset', '1024.png');
const outputDir = path.join(root, 'build', 'appx');
const scales = [100, 125, 150, 200, 400];

function render(source, width, height) {
  if (width === height) return source.resize({ width, height, quality: 'best' });
  if (width < height) throw new Error(`Unsupported non-square size: ${width}x${height}`);

  const logo = source.resize({ width: height, height, quality: 'best' });
  const bitmap = logo.toBitmap();
  const canvas = Buffer.alloc(width * height * 4);
  const x = Math.floor((width - height) / 2);
  const rowBytes = height * 4;

  for (let y = 0; y < height; y += 1) {
    bitmap.copy(canvas, (y * width + x) * 4, y * rowBytes, (y + 1) * rowBytes);
  }

  return nativeImage.createFromBitmap(canvas, { width, height });
}

function writeAsset(source, name, width, height) {
  const image = render(source, width, height);
  const png = image.toPNG();
  if (png.length === 0) throw new Error(`Could not encode ${name} at ${width}x${height}`);

  const outputPath = path.join(outputDir, `${name}.png`);
  writeFileSync(outputPath, png);
  process.stdout.write(`${path.relative(root, outputPath)} ${width}x${height}\n`);
}

app
  .whenReady()
  .then(() => {
    const source = nativeImage.createFromPath(sourcePath);
    if (source.isEmpty()) throw new Error(`Could not read source icon: ${sourcePath}`);

    mkdirSync(outputDir, { recursive: true });

    for (const [name, width, height] of [
      ['StoreLogo', 50, 50],
      ['Square150x150Logo', 150, 150],
      ['Wide310x150Logo', 310, 150],
    ]) {
      writeAsset(source, name, width, height);
      for (const scale of scales) {
        writeAsset(source, `${name}.scale-${scale}`, Math.round((width * scale) / 100), Math.round((height * scale) / 100));
      }
    }

    writeAsset(source, 'Square44x44Logo', 44, 44);
    for (const size of [16, 24, 32, 48]) {
      writeAsset(source, `Square44x44Logo.targetsize-${size}`, size, size);
    }

    app.exit(0);
  })
  .catch((error) => {
    console.error(error);
    app.exit(1);
  });
