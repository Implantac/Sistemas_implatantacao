import React, { useState } from 'react';
import { BarChart3, TrendingUp, PieChart, Activity } from 'lucide-react';

interface ChartData {
  name: string;
  value: number;
  color?: string;
}

interface AdvancedChartsProps {
  title: string;
  data: ChartData[];
  type: 'bar' | 'line' | 'pie' | 'area';
  height?: number;
}

export const AdvancedCharts: React.FC<AdvancedChartsProps> = ({
  title,
  data,
  type,
  height = 300
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const maxValue = Math.max(...data.map(d => d.value));
  const colors = [
    '#4F46E5', '#7C3AED', '#EC4899', '#F59E0B',
    '#10B981', '#3B82F6', '#8B5CF6', '#EF4444'
  ];

  const renderBarChart = () => {
    return (
      <div className="flex items-end justify-between h-full space-x-2 px-4">
        {data.map((item, index) => {
          const percentage = (item.value / maxValue) * 100;
          const isHovered = hoveredIndex === index;

          return (
            <div
              key={index}
              className="flex-1 flex flex-col items-center space-y-2 group"
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <div className="relative w-full flex flex-col items-center">
                {isHovered && (
                  <div className="absolute -top-12 bg-gray-900 text-white px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap z-10 animate-fadeIn">
                    {item.value.toLocaleString('pt-BR')}
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-full">
                      <div className="border-4 border-transparent border-t-gray-900" />
                    </div>
                  </div>
                )}
                <div
                  className="w-full rounded-t-lg transition-all duration-300 cursor-pointer"
                  style={{
                    height: `${percentage}%`,
                    backgroundColor: item.color || colors[index % colors.length],
                    transform: isHovered ? 'scaleY(1.05)' : 'scaleY(1)',
                    transformOrigin: 'bottom'
                  }}
                />
              </div>
              <span className="text-xs text-gray-600 dark:text-gray-400 text-center truncate w-full">
                {item.name}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderPieChart = () => {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    let currentAngle = 0;
    const radius = 80;
    const centerX = 100;
    const centerY = 100;

    return (
      <div className="flex items-center justify-center space-x-8">
        <svg width="200" height="200" viewBox="0 0 200 200">
          {data.map((item, index) => {
            const percentage = item.value / total;
            const angle = percentage * 360;
            const startAngle = currentAngle;
            const endAngle = currentAngle + angle;

            const x1 = centerX + radius * Math.cos((startAngle - 90) * Math.PI / 180);
            const y1 = centerY + radius * Math.sin((startAngle - 90) * Math.PI / 180);
            const x2 = centerX + radius * Math.cos((endAngle - 90) * Math.PI / 180);
            const y2 = centerY + radius * Math.sin((endAngle - 90) * Math.PI / 180);

            const largeArcFlag = angle > 180 ? 1 : 0;
            const pathData = `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;

            currentAngle += angle;

            return (
              <path
                key={index}
                d={pathData}
                fill={item.color || colors[index % colors.length]}
                className="transition-all duration-300 hover:opacity-80 cursor-pointer"
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                style={{
                  transform: hoveredIndex === index ? 'scale(1.05)' : 'scale(1)',
                  transformOrigin: 'center'
                }}
              />
            );
          })}
          <circle
            cx={centerX}
            cy={centerY}
            r={radius * 0.6}
            fill="white"
            className="dark:fill-gray-800"
          />
        </svg>

        <div className="space-y-2">
          {data.map((item, index) => (
            <div
              key={index}
              className={`flex items-center space-x-2 p-2 rounded-lg transition-all duration-200 ${
                hoveredIndex === index ? 'bg-gray-100 dark:bg-gray-700' : ''
              }`}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: item.color || colors[index % colors.length] }}
              />
              <div className="flex-1">
                <div className="text-sm font-medium text-gray-900 dark:text-white">
                  {item.name}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {item.value.toLocaleString('pt-BR')} ({((item.value / total) * 100).toFixed(1)}%)
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderLineChart = () => {
    const points = data.map((item, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = 100 - (item.value / maxValue) * 80;
      return `${x},${y}`;
    }).join(' ');

    return (
      <div className="relative h-full px-4">
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id="lineGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={colors[0]} stopOpacity="0.3" />
              <stop offset="100%" stopColor={colors[0]} stopOpacity="0" />
            </linearGradient>
          </defs>

          <polyline
            fill="url(#lineGradient)"
            points={`0,100 ${points} 100,100`}
            className="transition-all duration-300"
          />

          <polyline
            fill="none"
            stroke={colors[0]}
            strokeWidth="0.5"
            points={points}
            className="transition-all duration-300"
          />

          {data.map((item, index) => {
            const x = (index / (data.length - 1)) * 100;
            const y = 100 - (item.value / maxValue) * 80;
            const isHovered = hoveredIndex === index;

            return (
              <g key={index}>
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? 1.5 : 1}
                  fill="white"
                  stroke={colors[0]}
                  strokeWidth="0.5"
                  className="cursor-pointer transition-all duration-200"
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
              </g>
            );
          })}
        </svg>

        <div className="flex justify-between mt-2">
          {data.map((item, index) => (
            <span
              key={index}
              className="text-xs text-gray-600 dark:text-gray-400"
              style={{ width: `${100 / data.length}%`, textAlign: 'center' }}
            >
              {item.name}
            </span>
          ))}
        </div>
      </div>
    );
  };

  const getIcon = () => {
    switch (type) {
      case 'bar':
        return <BarChart3 size={20} />;
      case 'pie':
        return <PieChart size={20} />;
      case 'line':
        return <TrendingUp size={20} />;
      case 'area':
        return <Activity size={20} />;
      default:
        return <BarChart3 size={20} />;
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-br from-accent to-accent-dark rounded-lg text-white">
            {getIcon()}
          </div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            {title}
          </h3>
        </div>
      </div>

      <div style={{ height: `${height}px` }}>
        {type === 'bar' && renderBarChart()}
        {type === 'pie' && renderPieChart()}
        {(type === 'line' || type === 'area') && renderLineChart()}
      </div>
    </div>
  );
};
