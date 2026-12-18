'use client';

/**
 * HCI (Data visualisation lecture + perceptible information):
 * Charts are pictures, so screen-reader users and people who struggle to read
 * colours or small axes get (1) a one-sentence text summary and (2) a
 * "Show the numbers" table with the exact values.
 */
export function ChartFigure({
  summary,
  columns,
  rows,
  children,
}: {
  summary: string;
  columns: string[];
  rows: (string | number)[][];
  children: React.ReactNode;
}) {
  return (
    <figure className="space-y-3">
      <div aria-hidden="true">{children}</div>
      <figcaption className="text-sm text-muted-foreground">{summary}</figcaption>
      {rows.length > 0 && (
        <details className="rounded-lg border bg-muted/30 text-sm">
          <summary className="cursor-pointer px-3 py-2 font-medium">Show the numbers as a table</summary>
          <div className="max-h-64 overflow-auto px-3 pb-3">
            <table className="w-full">
              <thead>
                <tr className="border-b text-left">
                  {columns.map((c) => (
                    <th key={c} scope="col" className="py-1.5 pr-3 font-semibold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-b border-border/40">
                    {r.map((cell, j) => (
                      <td key={j} className="py-1.5 pr-3">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}
