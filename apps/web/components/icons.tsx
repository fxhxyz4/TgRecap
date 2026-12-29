import type { ReactNode } from "react"

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox='0 0 24 24'
    className='size-5'
    fill='none'
    stroke='currentColor'
    strokeWidth='2'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden
  >
    {children}
  </svg>
)

export const SunIcon = () => (
  <Icon>
    <circle
      cx='12'
      cy='12'
      r='4'
    />
    <path d='M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' />
  </Icon>
)

export const MoonIcon = () => (
  <Icon>
    <path d='M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z' />
  </Icon>
)

export const MenuIcon = ({ open }: { open: boolean }) => (
  <Icon>
    <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 8h16M4 16h16"} />
  </Icon>
)

export const ExternalIcon = () => (
  <Icon>
    <path d='M8 16L16 8M9 8h7v7' />
  </Icon>
)

export const PauseIcon = () => (
  <Icon>
    <path d='M9 6v12M15 6v12' />
  </Icon>
)

export const PlayIcon = () => (
  <Icon>
    <path d='M8 5l11 7-11 7z' />
  </Icon>
)

export const ArrowIcon = () => (
  <Icon>
    <path d='M9 5l7 7-7 7' />
  </Icon>
)

export const DownloadIcon = () => (
  <Icon>
    <path d='M12 4v11M7 11l5 5 5-5M5 20h14' />
  </Icon>
)

export const CloseIcon = () => (
  <Icon>
    <path d='M6 6l12 12M18 6L6 18' />
  </Icon>
)

export const ExpandIcon = () => (
  <Icon>
    <path d='M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7' />
  </Icon>
)
