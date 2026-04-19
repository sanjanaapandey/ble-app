import DeviceList from '../devices/DeviceList';

const UserDashboard = () => {
  return (
    <div>
      <h3 className="text-2xl font-semibold text-gray-700 mb-4">My Devices</h3>
      {/* The DeviceList component fetches the correct devices by itself */}
      <DeviceList />
    </div>
  );
};

export default UserDashboard;
