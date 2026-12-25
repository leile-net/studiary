export const STICKERS = [
  { id: 'heart', label: 'heart' },
  { id: 'star', label: 'star' },
  { id: 'smile', label: 'smile' },
  { id: 'apple', label: 'apple' },
  { id: 'spark', label: 'spark' },
  { id: 'pencil', label: 'pencil' },
  { id: 'flower', label: 'flower' },
  { id: 'cloud', label: 'cloud' },
  { id: 'coffee', label: 'coffee' },
  { id: 'leaf', label: 'leaf' },
]

export function Sticker({ name, size = 56 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 64 64',
    'aria-hidden': true,
  }
  if (name === 'heart') {
    return (
      <svg {...common}>
        <path d="M32 54s-18-11-22-22C7 22 12 14 20 14c5 0 8 3 12 8 4-5 7-8 12-8 8 0 13 8 10 18-4 11-22 22-22 22z" fill="#E5484D" stroke="#825623" strokeWidth="2" />
      </svg>
    )
  }
  if (name === 'star') {
    return (
      <svg {...common}>
        <path d="M32 6l7 16 17 2-13 11 4 17-15-9-15 9 4-17L8 24l17-2z" fill="#F2901F" stroke="#825623" strokeWidth="2" />
      </svg>
    )
  }
  if (name === 'smile') {
    return (
      <svg {...common}>
        <circle cx="32" cy="32" r="22" fill="#FFE98A" stroke="#825623" strokeWidth="2" />
        <circle cx="24" cy="28" r="2.4" fill="#3B2A14" />
        <circle cx="40" cy="28" r="2.4" fill="#3B2A14" />
        <path d="M22 38c3 6 17 6 20 0" fill="none" stroke="#3B2A14" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    )
  }
  if (name === 'apple') {
    return (
      <svg {...common}>
        <path d="M32 16c-2-6 6-10 10-8" fill="none" stroke="#3B2A14" strokeWidth="2" strokeLinecap="round" />
        <path d="M34 18c8 0 16 8 16 18 0 10-6 18-14 18-4 0-6-2-8-2s-4 2-8 2C12 54 6 46 6 36c0-10 8-18 16-18 4 0 8 2 12 0z" fill="#E5484D" stroke="#825623" strokeWidth="2" />
        <path d="M40 14c4 1 8 6 8 6" fill="none" stroke="#778D78" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  if (name === 'spark') {
    return (
      <svg {...common}>
        <path d="M32 4l4 18 18 4-18 4-4 18-4-18-18-4 18-4z" fill="#FDC686" stroke="#825623" strokeWidth="2" />
      </svg>
    )
  }
  if (name === 'pencil') {
    return (
      <svg {...common}>
        <path d="M14 46l28-28 6 6-28 28-8 2z" fill="#F2901F" stroke="#825623" strokeWidth="2" />
        <path d="M40 14l6 6" stroke="#825623" strokeWidth="2" />
        <path d="M14 46l2 8 8-2" fill="#FFE98A" stroke="#825623" strokeWidth="2" />
        <path d="M18 42l6 6" stroke="#825623" strokeWidth="2" />
      </svg>
    )
  }
  if (name === 'flower') {
    return (
      <svg {...common}>
        <circle cx="32" cy="18" r="8" fill="#F4A6B8" stroke="#825623" strokeWidth="2" />
        <circle cx="46" cy="32" r="8" fill="#F4A6B8" stroke="#825623" strokeWidth="2" />
        <circle cx="32" cy="46" r="8" fill="#F4A6B8" stroke="#825623" strokeWidth="2" />
        <circle cx="18" cy="32" r="8" fill="#F4A6B8" stroke="#825623" strokeWidth="2" />
        <circle cx="32" cy="32" r="6" fill="#FFE98A" stroke="#825623" strokeWidth="2" />
      </svg>
    )
  }
  if (name === 'cloud') {
    return (
      <svg {...common}>
        <path d="M18 44h28a10 10 0 0 0 2-20 14 14 0 0 0-26-4A9 9 0 0 0 18 44z" fill="#FBEBD0" stroke="#825623" strokeWidth="2" />
      </svg>
    )
  }
  if (name === 'coffee') {
    return (
      <svg {...common}>
        <path d="M14 22h28v16a10 10 0 0 1-10 10H24a10 10 0 0 1-10-10z" fill="#AD7434" stroke="#825623" strokeWidth="2" />
        <path d="M42 26h6a6 6 0 0 1 0 12h-6" fill="none" stroke="#825623" strokeWidth="2" />
        <path d="M22 14c0 4-4 4-4 8M32 12c0 4-4 4-4 8" fill="none" stroke="#825623" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M32 54C18 40 14 28 22 20c6 8 10 8 10 8s4 0 10-8c8 8 4 20-10 34z" fill="#778D78" stroke="#825623" strokeWidth="2" />
      <path d="M32 30v24" stroke="#3B2A14" strokeWidth="2" />
    </svg>
  )
}

export function BackIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19 12H6" fill="none" stroke="#825623" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M12 6.5 5.5 12 12 17.5" fill="none" stroke="#825623" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function PersonIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="3.4" fill="#825623" />
      <path d="M5 19.5c1.2-3.4 3.6-5 7-5s5.8 1.6 7 5" fill="#825623" />
    </svg>
  )
}

export function PinIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="pin">
      <path d="M12 22s7-7.4 7-12a7 7 0 1 0-14 0c0 4.6 7 12 7 12z" fill="#E5484D" stroke="#825623" strokeWidth="1.4" />
      <circle cx="12" cy="10" r="2.3" fill="#FBEBD0" />
    </svg>
  )
}

export function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6" fill="none" stroke="#825623" strokeWidth="2" />
      <path d="M15.5 15.5L20 20" stroke="#825623" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function PhotoIcon() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="#825623" strokeWidth="1.6" />
      <circle cx="9" cy="10" r="1.6" fill="#F2901F" />
      <path d="M5 16l4.2-3.2 2.6 2.2 2.4-2 4.8 3.6" fill="none" stroke="#825623" strokeWidth="1.6" />
    </svg>
  )
}

export function CameraIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 7.2 10.2 5h3.6L15 7.2H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.2a2 2 0 0 1 2-2h4z" fill="none" stroke="#825623" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="12" cy="13" r="3.3" fill="none" stroke="#825623" strokeWidth="1.6" />
      <circle cx="12" cy="13" r="1.4" fill="#F2901F" />
    </svg>
  )
}

export function Squiggle() {
  return (
    <svg className="squiggle" width="180" height="18" viewBox="0 0 180 18" aria-hidden="true">
      <path d="M2 11c18-8 22 8 40 0s22 8 40 0 22 8 40 0 22 8 40 0" fill="none" stroke="#F2901F" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
