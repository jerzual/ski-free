import { describe, expect, it } from "vitest";
import { createSteering, steerWithGamepads, steerWithPointer } from "./steering";

const pad = (x: number, y: number, connected = true) => ({ axes: [x, y, 0, 0], connected });

function pointer(x: number, y: number) {
  const steering = createSteering();
  steerWithPointer(steering, x, y);
  return steering.heading;
}

describe("steering", () => {
  it("gives the same heading for the same direction on both devices", () => {
    for (let degrees = 0; degrees < 360; degrees += 5) {
      const x = Math.cos((degrees * Math.PI) / 180);
      const y = Math.sin((degrees * Math.PI) / 180);
      const steering = createSteering();
      steerWithGamepads(steering, [pad(x, y)]);
      expect(steering.heading).toBeCloseTo(pointer(x * 300, y * 300), 10);
    }
  });

  it("goes down for down, and to the nearest side for uphill", () => {
    expect(pointer(0, 100)).toBe(0);
    expect(pointer(100, 0)).toBeCloseTo(Math.PI / 2);
    expect(pointer(-100, 0)).toBeCloseTo(-Math.PI / 2);
    expect(pointer(10, -100)).toBeCloseTo(Math.PI / 2);
    expect(pointer(-10, -100)).toBeCloseTo(-Math.PI / 2);
  });

  it("ignores cursor distance and stick tilt", () => {
    expect(pointer(50, 50)).toBeCloseTo(pointer(400, 400));
    const soft = createSteering();
    const full = createSteering();
    steerWithGamepads(soft, [pad(-0.3, 0.3)]);
    steerWithGamepads(full, [pad(-0.7, 0.7)]);
    expect(soft.heading).toBeCloseTo(full.heading);
  });

  it("keeps the last heading inside the dead zones", () => {
    const steering = createSteering();
    steerWithPointer(steering, 0, 100);
    steerWithPointer(steering, 5, -5);
    steerWithGamepads(steering, [null, pad(0.1, -0.1)]);
    expect(steering).toEqual({ heading: 0, device: "mouse" });
  });

  it("switches to the last device used, skipping idle and disconnected pads", () => {
    const steering = createSteering();
    steerWithGamepads(steering, [pad(-1, 0, false), pad(0, 0), pad(0, 1)]);
    expect(steering).toEqual({ heading: 0, device: "gamepad" });
    steerWithPointer(steering, 100, 0);
    expect(steering.device).toBe("mouse");
  });
});
