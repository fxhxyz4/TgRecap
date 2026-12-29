import { destination, pino } from "pino"

export const log = pino({ name: "worker" }, destination(2))
