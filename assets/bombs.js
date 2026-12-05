// MESMETRON screensaver module: "bombs"
// Green bombs falling at a slant across a plain black background, nose
// first, from the top right toward the bottom left. Every bomb is the same
// shape and size; each falls at its own speed, so some overtake others and
// they can pass over one another.
//
// Variants (right wheel): 0 = a light drop, 1 = a steady drop,
// 2 = a heavy barrage (more bombs, falling faster).
// Right wheel press: start the drop again.
//
// Module contract: see web.js. init(v) / draw(h) / remove(), with this
// module's own knob1 (brightness) and knob2 (variants) listeners.

(function() {
  const MAX = 60;
  const COUNT = new Uint8Array([30, 45, 60]);
  const SPEED = new Float32Array([0.8, 1, 1.3]);
  // Direction of fall: 50 degrees from straight down, toward the left.
  const DX = -0.766, DY = 0.643;
  // Sprite: one bomb drawn once at the fall angle, then stamped for every
  // bomb each frame. SW x SH pixels, centred on the bomb's middle.
  const SW = 26, SH = 24, HX = SW / 2, HY = SH / 2;
  // Bomb length in pixels is 20 * K
  const K = 1.15;
  // Bombs enter along the top edge or down the right edge. A start x across
  // 0..SPAN (at y = -HY) covers both, because the bombs drift left as they fall.
  const SPAN = 480 + Math.round((320 + SH) * -DX / DY);
  let variant = 0, n = 30, sp = 1, img = null;
  let brightnessStep = 20, lastKnob = 0;
  const bx = new Float32Array(MAX);
  const by = new Float32Array(MAX);
  const bv = new Float32Array(MAX);

  // Draw the bomb into a small 2bpp image. Shape is given along the bomb:
  // u runs from the tail (-10) to the nose (+10), v across it, scaled by K.
  function makeSprite() {
    const g = Graphics.createArrayBuffer(SW, SH, 2, { msb: true });
    // nose direction is (DX, DY); across is (DY, -DX)
    function pts(a) {
      const o = [];
      for (let i = 0; i < a.length; i += 2) {
        const u = a[i] * K, v = a[i + 1] * K;
        o.push(HX + u * DX + v * DY, HY + u * DY - v * DX);
      }
      return o;
    }
    // Oval body, rounded at both ends
    const body = [];
    for (let k = 0; k < 20; k++) {
      const t = k * Math.PI / 10;
      body.push(3 + 7 * Math.cos(t), 3.4 * Math.sin(t));
    }
    g.setColor(2)
      .fillPoly(pts(body))
      // narrow neck behind the body
      .fillPoly(pts([-3.5, -1.4, -6.5, -1.4, -6.5, 1.4, -3.5, 1.4]))
      // boxy tail fin, flaring out from the neck with a square end
      .fillPoly(pts([-6, -1.6, -7.4, -3.3, -10, -3.3, -10, 3.3, -7.4, 3.3, -6, 1.6]));
    // a darker spot on the nose
    const b = pts([8.2, 0]);
    g.setColor(1).setPixel(b[0], b[1]);
    img = g.asImage("object");
    img.transparent = 0;
  }

  // Put bomb i back in at the top / right edge with a new speed
  function drop(i) {
    bx[i] = Math.randInt(SPAN);
    by[i] = -HY - Math.randInt(40);
    bv[i] = (1.2 + Math.randInt(17) / 10) * sp;
  }

  function setup(v) {
    variant = v;
    n = COUNT[v];
    sp = SPEED[v];
    for (let i = 0; i < n; i++) {
      drop(i);
      // start already part of the way through the fall, spread over the screen
      const d = Math.randInt(420);
      bx[i] += DX * d;
      by[i] += DY * d;
    }
  }

  function onKnob1(dir, long) {  "ram";
    if (dir) {
      const now = getTime();
      if (now - lastKnob < 0.03) return;
      lastKnob = now;
      brightnessStep = E.clip(brightnessStep + (dir > 0 ? -1 : 1), 1, 20);
      Pip.setBrightness(brightnessStep / 20.0);
      if (Pip.playSound) Pip.playSound("HIGHLIGHT");
    }
    // dir === 0 && !long -> short press, reserved for this module. A long
    // press is handled by the launcher, which returns to the menu.
  }

  function onKnob2(dir) {  "ram";
    if (dir) {
      setup((variant + dir + 3) % 3);
      Pip.playSound("HIGHLIGHT");
    } else {
      setup(variant);
      Pip.playSound("SELECT");
    }
    h.clear();
  }

  return {
    id: "BOMBS",
    init: function(v) {
      makeSprite();
      setup(v);
      Pip.on("knob1", onKnob1);
      Pip.on("knob2", onKnob2);
    },
    draw: function(h) {  "ram";
      h.clear();
      for (let i = 0; i < n; i++) {
        bx[i] += DX * bv[i];
        by[i] += DY * bv[i];
        // Gone off the left or the bottom: drop it again
        if (bx[i] < -HX || by[i] > 320 + HY) drop(i);
        h.drawImage(img, (bx[i] - HX) | 0, (by[i] - HY) | 0);
      }
    },
    remove: function() {
      Pip.removeListener("knob1", onKnob1);
      Pip.removeListener("knob2", onKnob2);
      img = null;
    }
  };
});
