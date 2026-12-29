import { expect, it } from "vitest"

import { placeInQueue } from "./queue"

it("counts position and time, including progress already made", () => {
  const recap = (progress = 0) => ({ kind: "recap", progress })

  expect(placeInQueue([], [], 60)).toEqual({ position: 1, seconds: 60 })
  expect(placeInQueue([recap(), recap()], [recap(50)], 60)).toEqual({ position: 4, seconds: 210 })
  expect(placeInQueue([{ kind: "media", progress: 0 }], [], 60)).toEqual({ position: 2, seconds: 70 })
})
