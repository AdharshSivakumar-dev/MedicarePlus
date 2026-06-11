import clsx from 'clsx';

const variants = {
  primary: 'badge-primary',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  info: 'badge-info',
  neutral: 'badge-neutral',
};

export default function Badge({ children, variant = 'primary', className, icon }) {
  return (
    <span className={clsx(variants[variant], className)}>
      {icon && <span className="mr-1">{icon}</span>}
      {children}
    </span>
  );
}
