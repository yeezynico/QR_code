interface UnavailableNoticeProps {
  title: string
  children: string
}

function UnavailableNotice({ title, children }: UnavailableNoticeProps) {
  return (
    <aside className="unavailable-notice" role="note">
      <strong>{title}</strong>
      <p>{children}</p>
    </aside>
  )
}

export default UnavailableNotice
