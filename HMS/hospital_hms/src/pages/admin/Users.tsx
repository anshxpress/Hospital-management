import React, { useEffect, useState } from 'react';
import AddUser from '../../components/admin/AddUser';
import axiosInstance from '@/utils/axiosInstance';

import PatientAccess, { type Account } from '@/components/admin/PatientAccess'

const Users = () => {
  const [access, setAccess] = useState<Account | null>(null)
  const [error, setError] = useState('')
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 5;

  const fetchUsers = async (page = 1) => {
    try {
      const res = await axiosInstance.get(`users/allusers?page=${page}&limit=${limit}`);

      setError('');
      setAccess(null);
      setUsers(res.data.data);
      setCurrentPage(res.data.pagination.currentPage);
      setTotalPages(res.data.pagination.totalPages);
    } catch (err) {
      setError('Unable to load users.');
    }
  };

  useEffect(() => {
    fetchUsers(currentPage);
  }, [currentPage]);

  const recovery = async (user:any) => {
    const verified = !user.email_verified
    if (!confirm(verified ? 'Have you verified ownership of '+user.email+' for '+user.full_name+'? Enable recovery only after confirmation.' : 'Disable password recovery for '+user.email+'?')) return
    try {
      await axiosInstance.put('/users/'+user.user_id+'/recovery-email', {email:user.email,verified})
      await fetchUsers(currentPage)
    } catch { setError('Could not update the recovery address. Refresh users and retry.') }
  }

  const handleDelete = async (id: number) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this user?");

    if (!confirmDelete) return;

    await axiosInstance.delete(`/users/removeuser/${id}`);
    fetchUsers(currentPage);
  };

  const toggleStatus = async (user: any) => {
    const newStatus = user.isactive === 1 ? 2 : 1;

    await axiosInstance.put(`/users/update-status/${user.user_id}`, {
      isactive: newStatus
    });

    fetchUsers(currentPage);
  };

  return (
    <div className="content">
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      <div className="d-flex justify-content-between mb-3">
        <h4>Users</h4>
        <button
          className="btn btn-primary"
          data-bs-toggle="modal"
          data-bs-target="#add_user"
          onClick={() => setSelectedUser(null)}
        >
          New User
        </button>
      </div>

      {access && <PatientAccess key={access.user_id} account={access} close={() => setAccess(null)} />}
      {/* Table */}
      <div className="table-responsive">
        <table className="table">
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Email</th>
              <th>Mobile</th>
              <th>User Type</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {users.map((user: any) => (
              <tr key={user.user_id}>
                <td>{user.full_name}</td>
                <td>{user.email}
                  {user.isactive === 1 && user.email && <div><button className="btn btn-link btn-sm p-0" onClick={() => recovery(user)}>
                    {user.email_verified ? 'Disable email recovery' : 'Confirm recovery email'}
                  </button></div>}
                </td>
                <td>{user.mobile}</td>
                <td>{user.user_type}</td>

                <td>
                  <span className={`badge 
                    ${user.isactive === 1 ? 'bg-success' : 
                      user.isactive === 2 ? 'bg-warning' : 'bg-danger'}`}>

                    {user.isactive === 1 
                      ? 'Active' 
                      : user.isactive === 2 
                      ? 'Disabled' 
                      : 'Deleted'}
                  </span>
                </td>

                <td className="d-flex gap-2">
                  {user.isactive === 1 && ['PATIENT','USER','INSURANCE','DOCTOR'].includes(user.user_type) &&
                    <button className="btn btn-sm btn-outline-primary" onClick={() => setAccess(user)}>Patient access</button>}
                  <button
                    className="btn btn-warning btn-sm"
                    data-bs-toggle="modal"
                    data-bs-target="#add_user"
                    onClick={() => setSelectedUser(user)}
                  >
                    Edit
                  </button>

                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(user.user_id)}
                  >
                    Delete
                  </button>

                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => toggleStatus(user)}
                  >
                    {user.isactive === 1 ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}

            {users.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center">No users found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ✅ Pagination UI */}
      <div className="dataTables_paginate paging_simple_numbers">
        <ul className="pagination">

          {/* Previous */}
          <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
            <button
              className="page-link"
              onClick={() => setCurrentPage(prev => prev - 1)}
              disabled={currentPage === 1}
              title="Previous page"
            >
              <i className="ti ti-arrow-left" />
            </button>
          </li>

          {/* Page Numbers */}
          {[...Array(totalPages)].map((_, i) => (
            <li
              key={i}
              className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}
            >
              <button
                className="page-link"
                onClick={() => setCurrentPage(i + 1)}
              >
                {i + 1}
              </button>
            </li>
          ))}

          {/* Next */}
          <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
            <button
              className="page-link"
              onClick={() => setCurrentPage(prev => prev + 1)}
              disabled={currentPage === totalPages}
              title="Next page"
            >
              <i className="ti ti-arrow-right" />
            </button>
          </li>

        </ul>
      </div>

      {/* Modal */}
      <AddUser refresh={fetchUsers} selectedUser={selectedUser} />
    </div>
  );
};

export default Users;