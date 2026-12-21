export default function Card({ children, className = '', as: Tag = 'section' }) {
  return <Tag className={`glass-card p-4 sm:p-5 ${className}`}>{children}</Tag>
}
