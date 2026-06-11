import clsx from 'clsx';

export default function Card({ children, className, hoverable = false, gradient = false }) {
  if (gradient) {
    return (
      <div className={clsx('gradient-card', hoverable && 'hover:-translate-y-1 transition-transform', className)}>
        <div className="gradient-card-inner p-6">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className={clsx(hoverable ? 'glass-card-hover' : 'glass-card', 'p-6', className)}>
      {children}
    </div>
  );
}
