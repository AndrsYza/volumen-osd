import { test } from "node:test"
import assert from "node:assert/strict"
import {
  ease,
  fillHeightFor,
  isMuted,
  isRounded,
  parseLevel,
  settled,
} from "../widget/volume-logic.ts"

const THRESHOLD = 0.85

test("parseLevel acepta volúmenes normales y los acota a 0..1", () => {
  assert.equal(parseLevel("Volume: 0.50"), 0.5)
  assert.equal(parseLevel("Volume: 1.50"), 1)
  assert.equal(parseLevel("Volume: 0.00 [MUTED]"), 0)
})

test("parseLevel devuelve 0 ante salidas vacías o malformadas", () => {
  assert.equal(parseLevel(""), 0)
  assert.equal(parseLevel("sin volumen"), 0)
  assert.equal(parseLevel("Volume: ."), 0)
  assert.equal(parseLevel("Volume: -0.2"), 0)
})

test("isMuted detecta el estado MUTED", () => {
  assert.equal(isMuted("Volume: 0.50 [MUTED]"), true)
  assert.equal(isMuted("Volume: 0.50"), false)
})

test("isRounded cambia estrictamente por encima del 85%", () => {
  assert.equal(isRounded(0, THRESHOLD), false)
  assert.equal(isRounded(0.85, THRESHOLD), false)
  assert.equal(isRounded(0.851, THRESHOLD), true)
  assert.equal(isRounded(1, THRESHOLD), true)
})

test("fillHeightFor redondea a píxeles lógicos", () => {
  assert.equal(fillHeightFor(0, 203), 0)
  assert.equal(fillHeightFor(0.5, 203), 102)
  assert.equal(fillHeightFor(1, 203), 203)
})

test("ease aproxima el valor animado al objetivo", () => {
  assert.equal(ease(0, 1, 0.2), 0.2)
  assert.ok(Math.abs(ease(0.5, 0, 0.2) - 0.4) < 1e-9)
})

test("settled detecta la convergencia del easing", () => {
  assert.equal(settled(0.999, 1, 0.002), true)
  assert.equal(settled(0.99, 1, 0.002), false)
})
