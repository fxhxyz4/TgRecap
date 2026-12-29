import type { ErrorCode, ErrorNotice, NoticeParams } from "@recap/shared"

export class RecapError extends Error {
  override name = "RecapError"
  readonly notice: ErrorNotice

  constructor(code: ErrorCode, params?: NoticeParams) {
    super(params ? `${code} ${JSON.stringify(params)}` : code)
    this.notice = { code, params }
  }
}
