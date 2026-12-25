import { BackIcon } from './Icons.jsx'

export default function BackButton({ onClick }) {
  return (
    <button type="button" className="back" aria-label="Back to home" onClick={onClick}>
      <BackIcon />
    </button>
  )
}
