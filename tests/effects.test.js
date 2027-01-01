import assert from "node:assert/strict";
import { renderEffect } from "../effects.js";
for (const rate of [44100,48000]) {
  const cues = new Set();
  for (const kind of ["select","move","capture","castle","check","promote","success","error"]) {
    const samples = renderEffect(kind,rate);
    assert.equal(samples[0],0);
    assert.ok(Math.abs(samples.at(-1)) < .0001);
    const peak = samples.reduce((value,s) => Math.max(value, Math.abs(s)),0);
    const rms = Math.sqrt(samples.reduce((sum,s) => sum + s*s,0) / samples.length);
    assert.ok(peak < .25 && rms > .004 && rms < .06,kind);
    assert.ok(samples.length < rate*.3);
    cues.add(samples.slice(0,256).join(",") + samples.length);
  }
  assert.equal(cues.size,8);
}
console.log("Eight distinct effects passed peak, RMS and endpoint checks at 44.1 and 48 kHz.");
