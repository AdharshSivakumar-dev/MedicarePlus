import { forwardRef } from 'react';
import clsx from 'clsx';

const Input = forwardRef(({ label, error, className, ...props }, ref) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          {label}
        </label>
      )}
      <input
        ref={ref}
        className={clsx(
          'input w-full',
          error ? 'border-red-500 focus:ring-red-400' : 'border-gray-200 dark:border-white/10',
          className
        )}
        {...props}
      />
      {error && <p className="text-red-500 text-xs mt-1.5 font-medium">{error}</p>}
    </div>
  );
});

Input.displayName = 'Input';
export default Input;
