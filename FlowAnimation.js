import React from 'react';

const FlowAnimation = () => {
  return (
    <div className="flex justify-around items-center w-full max-w-lg mx-auto relative p-8">
      {/* 1. Solar Icon */}
      <div className="z-10 p-4 rounded-full bg-yellow-400">
        ☀️
      </div>

      {/* 2. Flow line from Solar to Inverter */}
      <div className="absolute w-1/3 h-1 bg-gray-300 top-1/2 -translate-y-1/2 left-1/4 transform -translate-x-1/2">
        {/* Animated element will go here */}
      </div>

      {/* 3. Inverter Icon */}
      <div className="z-10 p-4 rounded-full bg-blue-500">
        🔌
      </div>

      {/* 4. Flow line from Inverter to Pole */}
      <div className="absolute w-1/3 h-1 bg-gray-300 top-1/2 -translate-y-1/2 right-1/4 transform translate-x-1/2">
        {/* Animated element will go here */}
      </div>

      {/* 5. Pole Icon */}
      <div className="z-10 p-4 rounded-full bg-green-600">
        🌳
      </div>
    </div>
  );
};

export default FlowAnimation;