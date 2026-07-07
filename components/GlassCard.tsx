import { ReactNode } from 'react'

export default function GlassCard({
  children, className = '', hover = true, style,
}: {
  children: ReactNode; className?: string; hover?: boolean; style?: React.CSSProperties
}) {
  return (
    <div className={`glass ${hover ? 'glass-hover' : ''} p-6 ${className}`} style={style}>
      {children}
    </div>
  )
}
