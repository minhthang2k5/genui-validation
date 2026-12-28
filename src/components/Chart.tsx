import type { ChartComponent } from "../types";

const VIEW_WIDTH = 320;
const VIEW_HEIGHT = 180;
const PAD_X = 24;
const PAD_TOP = 16;
const PAD_BOTTOM = 32;
const PLOT_WIDTH = VIEW_WIDTH - PAD_X * 2;
const PLOT_HEIGHT = VIEW_HEIGHT - PAD_TOP - PAD_BOTTOM;

export function Chart({ kind, title, points }: ChartComponent) {
  const values = points.map((p) => p.value);
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(0, ...values);
  const range = maxVal === minVal ? 1 : maxVal - minVal;
  const zeroY = PAD_TOP + ((maxVal - 0) / range) * PLOT_HEIGHT;

  return (
    <figure className="genui-chart">
      {title !== undefined && title !== "" ? <h3>{title}</h3> : null}
      <svg
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        className="genui-chart__svg"
        role="img"
        aria-label={title ?? "Chart"}
      >
        <line
          x1={PAD_X}
          y1={zeroY}
          x2={VIEW_WIDTH - PAD_X}
          y2={zeroY}
          className="genui-chart__axis"
        />
        {kind === "line" ? (
          <LinePlot points={points} maxVal={maxVal} range={range} />
        ) : (
          <BarPlot points={points} maxVal={maxVal} range={range} zeroY={zeroY} />
        )}
      </svg>
    </figure>
  );
}

function BarPlot({
  points,
  maxVal,
  range,
  zeroY,
}: {
  points: ChartComponent["points"];
  maxVal: number;
  range: number;
  zeroY: number;
}) {
  const step = PLOT_WIDTH / points.length;
  const barWidth = Math.max(8, step * 0.6);

  return (
    <>
      {points.map((point, index) => {
        const valY = PAD_TOP + ((maxVal - point.value) / range) * PLOT_HEIGHT;
        const y = Math.min(valY, zeroY);
        const height = Math.abs(zeroY - valY);
        const x = PAD_X + index * step + (step - barWidth) / 2;

        return (
          <g key={index}>
            <rect
              data-point=""
              data-value={point.value}
              x={x}
              y={y}
              width={barWidth}
              height={height}
              className="genui-chart__bar"
            />
            <text
              x={x + barWidth / 2}
              y={VIEW_HEIGHT - 10}
              textAnchor="middle"
              className="genui-chart__label"
            >
              {point.label}
            </text>
          </g>
        );
      })}
    </>
  );
}

function LinePlot({
  points,
  maxVal,
  range,
}: {
  points: ChartComponent["points"];
  maxVal: number;
  range: number;
}) {
  const coords = points.map((point, index) => {
    const x =
      points.length === 1
        ? PAD_X + PLOT_WIDTH / 2
        : PAD_X + (index / (points.length - 1)) * PLOT_WIDTH;
    const y = PAD_TOP + ((maxVal - point.value) / range) * PLOT_HEIGHT;
    return { x, y, point };
  });

  const polyPoints = coords.map((c) => `${c.x},${c.y}`).join(" ");

  return (
    <>
      <polyline
        fill="none"
        points={polyPoints}
        className="genui-chart__line"
      />
      {coords.map(({ x, y, point }, index) => (
        <g key={index}>
          <circle
            data-point=""
            data-value={point.value}
            cx={x}
            cy={y}
            r={4}
            className="genui-chart__dot"
          />
          <text
            x={x}
            y={VIEW_HEIGHT - 10}
            textAnchor="middle"
            className="genui-chart__label"
          >
            {point.label}
          </text>
        </g>
      ))}
    </>
  );
}
