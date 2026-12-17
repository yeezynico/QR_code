import type { Role } from '../types'

interface RoleIllustrationProps {
  role: Role
}

const roleDescriptions: Record<Role, string> = {
  admin: 'Illustration d’un responsable pédagogique',
  teacher: 'Illustration d’un intervenant',
  student: 'Illustration d’un étudiant',
}

function RoleIllustration({ role }: RoleIllustrationProps) {
  return (
    <svg
      className={`role-illustration role-illustration--${role}`}
      viewBox="0 0 240 190"
      role="img"
      aria-label={roleDescriptions[role]}
    >
      <ellipse className="illustration__shadow" cx="120" cy="168" rx="76" ry="12" />
      <rect className="illustration__backdrop" x="30" y="12" width="180" height="156" rx="36" />
      <path className="illustration__body" d="M66 157c4-37 23-56 54-56s50 19 54 56v8H66z" />
      <circle className="illustration__skin" cx="120" cy="69" r="31" />
      <path className="illustration__hair" d="M89 69c0-25 13-38 32-38 19 0 31 14 31 35-8-2-15-9-18-17-10 10-25 15-45 16z" />
      {role === 'admin' && (
        <g className="illustration__detail">
          <rect x="151" y="98" width="31" height="38" rx="5" />
          <path d="M159 109h15m-15 8h15m-15 8h10" />
        </g>
      )}
      {role === 'teacher' && (
        <g className="illustration__detail">
          <rect x="43" y="91" width="42" height="33" rx="4" />
          <path d="M51 101h25m-25 8h18m-18 8h21" />
        </g>
      )}
      {role === 'student' && (
        <g className="illustration__detail">
          <path d="M146 119l21-10 16 28-21 10z" />
          <path d="M164 116l16 27" />
        </g>
      )}
    </svg>
  )
}

export default RoleIllustration
