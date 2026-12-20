export default function Card({ children, className = '', as: Tag = 'section' }) {
  return (
    <Tag className={`rounded-xl border border-surface bg-canvas p-5 shadow-elevated ${className}`}>
      {children}
    </Tag>
  )
}
