import type { TableComponent } from "../types";

export function Table({ columns, rows }: TableComponent) {
  return (
    <table className="genui-table">
      <thead>
        <tr>
          {columns.map((col, colIndex) => (
            <th key={colIndex}>{col}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {row.map((cell, cellIndex) => (
              <td key={cellIndex}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
