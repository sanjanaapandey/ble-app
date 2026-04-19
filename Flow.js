import React from 'react';
import { MdOutlineSolarPower } from "react-icons/md";
import { LuUtilityPole } from "react-icons/lu";

export default function EnergyFlowDiagram({ showConsumption }) {
  console.log("showConsumption:", showConsumption);
  
  // Use fixed coordinate system width and height
  const viewBoxWidth = 800;
  const viewBoxHeight = 400;

  // Function to convert an X-coordinate (0-800) into a percentage for Tailwind left/right
  const getXPercent = (x) => `${(x / viewBoxWidth) * 100}%`;
  // Function to convert a Y-coordinate (0-400) into a percentage for Tailwind top/bottom
  const getYPercent = (y) => `${(y / viewBoxHeight) * 100}%`;

  // Define key positions relative to the 800x400 viewBox
  const positions = {
    solar: { x: 100, y: 50 },
    grid: { x: 700, y: 50 },
    inverter: { x: 400, y: 200 },
    consumption: { x: 700, y: 350 },
  };

  return (
    // Outer Container
    <div className="flex items-center justify-center p-4 h-96">

      {/* INNER CONTAINER MODIFICATION: 
        We change max-w-4xl to max-w-[800px] (or another fixed max-width like max-w-2xl) 
        to prevent the diagram from stretching indefinitely on very wide screens. 
        Since the coordinate system is 800px wide, this is a sensible limit.
      */}
      <div className="relative w-full h-full max-w-[700px]">

        {/* --- 1. Nodes (Using Percentages for Absolute Positioning) --- */}

        {/* Solar Panel */}
        <div
          className="absolute flex flex-col items-center"
          style={{
            left: getXPercent(positions.solar.x),
            top: getYPercent(positions.solar.y),
            transform: 'translate(-50%, -50%)' // Center the element
          }}
        >
          <div className="w-16 h-16 bg-blue-500 rounded-lg flex items-center justify-center shadow-lg">
            <MdOutlineSolarPower
              className="w-10 h-10 text-white"
            />
          </div>
        </div>

        {/* Grid */}
        {
          !showConsumption && (
            <div
              className="absolute flex flex-col items-center"
              style={{
                left: getXPercent(positions.grid.x),
                top: getYPercent(positions.grid.y),
                transform: 'translate(-50%, -50%)'
              }}
            >
              <div className="w-16 h-16 bg-gray-500 rounded-lg flex items-center justify-center shadow-lg">
                <LuUtilityPole className="w-10 h-10 text-white" />
              </div>
            </div>
          )
        }
        

        {/* Center Inverter */}
        <div
          className="absolute flex flex-col items-center"
          style={{
            left: getXPercent(positions.inverter.x),
            top: getYPercent(positions.inverter.y),
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="w-12 h-16 bg-orange-500 rounded flex flex-col items-center justify-center shadow-lg">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <div className="text-xs text-white font-bold mt-1">INV</div>
          </div>
        </div>

        {/* Consumption */}
        {
          showConsumption && (
            <div
              className="absolute flex flex-col items-center"
              style={{
                left: getXPercent(positions.consumption.x),
                top: getYPercent(positions.consumption.y),
                transform: 'translate(-50%, -50%)'
              }}
            >
              <div className="w-16 h-16 bg-red-500 rounded-lg flex items-center justify-center shadow-lg">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
              <div className="text-xs text-gray-500 mt-2">Consumption</div>
            </div>
          )
        }


        {/* --- 2. SVG Paths (Using viewBox and Relative Coordinates) --- */}

        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`} style={{ zIndex: 0 }}>
          <defs>
            {/* Gradients */}
            <linearGradient id="solarGradient" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" style={{ stopColor: '#3b82f6', stopOpacity: 1 }} /><stop offset="100%" style={{ stopColor: '#f97316', stopOpacity: 1 }} /></linearGradient>
            <linearGradient id="gridGradient" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" style={{ stopColor: '#f97316', stopOpacity: 1 }} /><stop offset="100%" style={{ stopColor: '#6b7280', stopOpacity: 1 }} /></linearGradient>
            <linearGradient id="consumptionGradient" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" style={{ stopColor: '#f97316', stopOpacity: 1 }} /><stop offset="100%" style={{ stopColor: '#ef4444', stopOpacity: 1 }} /></linearGradient>
          </defs>

          {/* Solar to Inverter Path */}
          <path
            d={`M ${positions.solar.x} ${positions.solar.y + 20} 
                L ${positions.solar.x} ${positions.inverter.y - 30} 
                Q ${positions.solar.x} ${positions.inverter.y - 10} ${positions.solar.x + 20} ${positions.inverter.y - 10} 
                L ${positions.inverter.x - 20} ${positions.inverter.y - 10}`}
            fill="none" stroke="url(#solarGradient)" strokeWidth="8" strokeLinecap="round"
          />

          {/* Inverter to Grid Path */}
          { !showConsumption && (
              <path
                d={`M ${positions.inverter.x + 20} ${positions.inverter.y - 10} 
                L ${positions.grid.x - 20} ${positions.inverter.y - 10} 
                Q ${positions.grid.x} ${positions.inverter.y - 10} ${positions.grid.x} ${positions.inverter.y - 30} 
                L ${positions.grid.x} ${positions.grid.y + 20}`}
                fill="none" stroke="url(#gridGradient)" strokeWidth="8" strokeLinecap="round"
              />
          )}
        

          {/* Inverter to Consumption Path */}
          {
            showConsumption && (
              <path
                d={`M ${positions.inverter.x + 20} ${positions.inverter.y + 10} 
                L ${positions.consumption.x - 20} ${positions.inverter.y + 10} 
                Q ${positions.consumption.x} ${positions.inverter.y + 10} ${positions.consumption.x} ${positions.inverter.y + 30} 
                L ${positions.consumption.x} ${positions.consumption.y - 20}`}
                fill="none" stroke="url(#consumptionGradient)" strokeWidth="8" strokeLinecap="round"
              />
            )
          }
          {/* --- 3. Animated Particles (Using ViewBox Coordinates) --- */}

          {/* Solar Particle */}
          <circle r="6" fill="#3b82f6">
            <animateMotion dur="3s" repeatCount="indefinite"
              path={`M ${positions.solar.x} ${positions.solar.y + 20} 
                    L ${positions.solar.x} ${positions.inverter.y - 30} 
                    Q ${positions.solar.x} ${positions.inverter.y - 10} ${positions.solar.x + 20} ${positions.inverter.y - 10} 
                    L ${positions.inverter.x - 20} ${positions.inverter.y - 10}`}
            />
          </circle>
          {/* Grid Particle */}
          {
            !showConsumption && (
              <circle r="6" fill="#6b7280">
                <animateMotion dur="3s" repeatCount="indefinite"
                  path={`M ${positions.inverter.x + 20} ${positions.inverter.y - 10} 
                        L ${positions.grid.x - 20} ${positions.inverter.y - 10} 
                        Q ${positions.grid.x} ${positions.inverter.y - 10} ${positions.grid.x} ${positions.inverter.y - 30} 
                        L ${positions.grid.x} ${positions.grid.y + 20}`}
                />
              </circle>
            )
          }

          {/* Consumption Particle */}
          {
            showConsumption && (
              <circle r="6" fill="#ef4444">
                <animateMotion dur="3s" repeatCount="indefinite"
                  path={`M ${positions.inverter.x + 20} ${positions.inverter.y + 10} 
                    L ${positions.consumption.x - 20} ${positions.inverter.y + 10} 
                    Q ${positions.consumption.x} ${positions.inverter.y + 10} ${positions.consumption.x} ${positions.inverter.y + 30} 
                    L ${positions.consumption.x} ${positions.consumption.y - 20}`}
                />
              </circle>
            )
          }


          {/* Connection dots on paths (positioned at the inverter connection points) */}
          <circle cx={positions.inverter.x - 20} cy={positions.inverter.y - 10} r="6" fill="#f97316" className="animate-pulse" />
          <circle cx={positions.inverter.x + 20} cy={positions.inverter.y - 10} r="6" fill="#f97316" className="animate-pulse" />
          {
            showConsumption && (
              <circle cx={positions.inverter.x + 20} cy={positions.inverter.y + 10} r="6" fill="#f97316" className="animate-pulse" />

            )
          }
        </svg>
      </div>
    </div>
  );
}