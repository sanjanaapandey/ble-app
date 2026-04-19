import PlantList from '../features/plants/PlantList';
import { useAuth } from '../hooks/useAuth';

const MerchantDashboard = () => {
  console.log('md rendered');

  const { user } = useAuth();

  return (
    <div>
      <h3 className="text-4xl ml-6 font-black text-orange-700 pb-2 mb-3 inline-block relative">
        Your Plants
        {/* Decorative bottom line with subtle shadow */}
      </h3>
      <p className="mb-6 text-orange-600 text-lg ml-6">
        Select a plant below to manage its details.
      </p>
      <PlantList />
    </div>
  );
};

export default MerchantDashboard;