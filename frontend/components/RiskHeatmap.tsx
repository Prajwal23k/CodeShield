"use client";

import { Treemap, ResponsiveContainer, Tooltip } from "recharts";

interface RiskData {
  name: string;
  size: number;
  risk: number;
  path?: string;
}

interface RiskHeatmapProps {
  data: RiskData[];
}

function getColor(risk: number): string {
  if (risk < 30) return "#22c55e";
  if (risk < 60) return "#eab308";
  if (risk < 80) return "#f97316";
  return "#ef4444";
}

interface TreemapNode {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  risk?: number;
  fullPath?: string;
  size?: number;
}

export default function RiskHeatmap({ data }: RiskHeatmapProps) {
  const formattedData = data.map((item) => ({
    name: item.name.split("/").pop() || item.name,
    size: item.size || 100,
    risk: item.risk,
    fullPath: item.name,
  }));

  const CustomContent = (props: TreemapNode) => {
    const { x = 0, y = 0, width = 0, height = 0, name = '', risk = 0 } = props;
    
    if (width < 30 || height < 20) return null;
    
    return (
      <g>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill={getColor(risk)}
          stroke="#fff"
          strokeWidth={2}
        />
        {width > 50 && height > 30 && (
          <text
            x={x + width / 2}
            y={y + height / 2}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#fff"
            fontSize={12}
            fontWeight={600}
          >
            {name.length > 15 ? name.slice(0, 12) + "..." : name}
          </text>
        )}
      </g>
    );
  };

  return (
    <div className="h-[400px] w-full bg-white rounded-lg p-4">
      <ResponsiveContainer width="100%" height="100%">
        <Treemap
          data={formattedData}
          dataKey="size"
          aspectRatio={4 / 3}
          stroke="#fff"
          content={CustomContent as any}
        >
          <Tooltip
            content={({ payload }) => {
              if (payload && payload.length > 0) {
                const item = payload[0].payload as TreemapNode;
                return (
                  <div className="bg-white p-3 rounded shadow-lg border">
                    <p className="font-medium">{item.fullPath}</p>
                    <p className="text-sm">Risk Score: {item.risk?.toFixed(1)}</p>
                    <p className="text-sm">Size: {item.size} lines</p>
                  </div>
                );
              }
              return null;
            }}
          />
        </Treemap>
      </ResponsiveContainer>
    </div>
  );
}