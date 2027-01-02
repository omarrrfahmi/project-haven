import test from "node:test";
import assert from "node:assert/strict";
import { imageDimensions } from "../files.mjs";
test("PNG dimensions are bounded before decoding", () => {
  const png = new Uint8Array(24);
  png.set([137, 80, 78, 71, 13, 10, 26, 10]);
  const view = new DataView(png.buffer);
  view.setUint32(16, 640);
  view.setUint32(20, 480);
  assert.deepEqual(imageDimensions(png), { width: 640, height: 480 });
  view.setUint32(16, 100000);
  assert.throws(() => imageDimensions(png), /limit/);
});
test("Malformed and truncated JPEG segments fail closed", () => {
  assert.throws(
    () => imageDimensions(new Uint8Array([255, 216, 255, 192, 255, 255])),
    /Malformed/,
  );
  assert.throws(
    () => imageDimensions(new Uint8Array([255, 216, 255])),
    /dimensions/,
  );
});
