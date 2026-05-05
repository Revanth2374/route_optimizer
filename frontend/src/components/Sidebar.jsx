import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Sidebar({ open, onToggle, children }) {
  return (
    <aside style={{
      width: open ? '340px' : '0',
      minWidth: open ? '340px' : '0',
      height: '100%',
      background: 'var(--bg-deep)',
      borderRight: '1px solid var(--border-subtle)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1), min-width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
      position: 'relative',
      flexShrink: 0,
    }}>
      {/* Toggle button */}
      <button
        onClick={onToggle}
        style={{
          position: 'absolute',
          top: '12px',
          right: '-14px',
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-active)',
          color: 'var(--accent-cyan)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50,
          cursor: 'pointer',
          boxShadow: 'var(--shadow-glow)',
        }}
      >
        {open ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
      </button>

      {open && (
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}>
          {children}
        </div>
      )}
    </aside>
  )
}