export type LocalTime = {
  year: number
  month: number
  hour: number
  weekday: number
  day: string
}

export const localTimeIn = (timeZone: string): ((date: Date) => LocalTime) => {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
  })

  return date => {
    const parts = Object.fromEntries(format.formatToParts(date).map(p => [p.type, p.value]))
    const day = `${parts.year}-${parts.month}-${parts.day}`

    return {
      year: Number(parts.year),
      month: Number(parts.month),
      hour: Number(parts.hour),
      weekday: new Date(`${day}T00:00:00Z`).getUTCDay() || 7,
      day,
    }
  }
}

export const recapYear = (now: Date, timeZone: string): number => {
  const { year, month } = localTimeIn(timeZone)(now)
  return month === 1 ? year - 1 : year
}
