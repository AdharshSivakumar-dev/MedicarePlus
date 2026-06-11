export default function Table({ columns, data, emptyMessage = "No data available." }) {
  return (
    <div className="overflow-x-auto w-full border border-gray-200 dark:border-white/10 rounded-2xl">
      <table className="data-table w-full text-left border-collapse">
        <thead>
          <tr>
            {columns.map((col, idx) => (
              <th key={idx} className="bg-surface-secondary dark:bg-dark-surface p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-white/10">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="p-8 text-center text-gray-500 dark:text-gray-400">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors group">
                {columns.map((col, cIdx) => (
                  <td key={cIdx} className="p-4 border-b border-gray-100 dark:border-white/5 text-gray-800 dark:text-gray-200 text-sm">
                    {col.accessor ? row[col.accessor] : col.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
