import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getUsers } from '../../api/mockApis';

const UserList = ({merchantId}) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  // const ROLES = {
  //   ADMIN: 'admin',
  //   MERCHANT: 'merchant',
  //   USER: 'user',
  // };
  // const currentUser = { id: 'merchant-1', name: 'Global Tech Merchants', email: 'merchant1@example.com', role: ROLES.MERCHANT, userIds: ['user-1', 'user-2'] }

  const { user: currentUser } = useAuth();

  console.log('user')
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUsers = async () => {

      if (!currentUser) return;

      try {
        // setLoading(true);
        console.log("Id",merchantId)
        const userList = await getUsers(currentUser,merchantId);
        console.log('usl', userList)
        setUsers(userList);
      } catch (error) {
        console.log('sdfsf')
        console.error("Failed to fetch users:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [currentUser]);

  const handleUserClick = (userId) => {
    // Navigate to a page showing devices for this specific user
    navigate(`/users/${userId}/devices`);
  };

  // if (loading) {
  //   return <div className="text-center p-4">Loading ussers...</div>;
  // }

  if (users.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-bold mb-4">Users</h2>
        <p>No users to display.</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-4">Users</h2>
      <ul className="divide-y divide-gray-200">
        {users.map((user) => (
          <li
            key={user.id}
            onClick={() => user.role !== 'merchant' && handleUserClick(user.id)}
            className={`py-3 flex justify-between items-center ${user.role !== 'merchant' ? 'cursor-pointer hover:bg-gray-50' : ''}`}
          >
            <div>
              <p className="text-md font-medium text-gray-900">{user.name}</p>
              <p className="text-sm text-gray-500">{user.email}</p>
            </div>
            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
              {user.role}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default UserList;

