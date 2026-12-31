import React, { useEffect } from 'react';
import axiosInstance from '@/utils/axiosInstance';
import { useFormik } from 'formik';
import * as Yup from 'yup';

const ROLE_TYPES = [
  'INSURANCE','HR','LAB','ACCOUNTANT',
  'PHARMACY','RECEPTIONIST','PATIENT','DOCTOR','ADMIN'
];

interface SelectedUser {
  user_id: number | string;
  full_name?: string;
  email?: string;
  mobile?: string;
  user_type?: string;
  isactive?: number;
}

interface AddUserProps {
  refresh: () => void;
  selectedUser?: SelectedUser | null;
}

interface AddUserFormValues {
  fullName: string;
  email: string;
  mobile: string;
  role: string;
  password: string;
  confirmPassword: string;
}

const AddUser = ({ refresh, selectedUser }: AddUserProps) => {

  const formik = useFormik<AddUserFormValues>({
    initialValues: {
      fullName: selectedUser?.full_name || '',
      email: selectedUser?.email || '',
      mobile: selectedUser?.mobile || '',
      role: selectedUser?.user_type || '',
      password: '',
      confirmPassword: ''
    },

    validationSchema: Yup.object({
      fullName: Yup.string().required('Full Name is required'),

      email: Yup.string()
        .email('Invalid email')
        .required('Email is required'),

      mobile: Yup.string()
        .matches(/^[0-9]{10}$/, 'Mobile must be 10 digits')
        .required('Mobile is required'),

      role: Yup.string().required('Role is required'),

      password: selectedUser
        ? Yup.string()
        : Yup.string().min(6, 'Minimum 6 characters').required('Password is required'),

      confirmPassword: selectedUser
        ? Yup.string()
        : Yup.string()
            .oneOf([Yup.ref('password')], 'Passwords must match')
            .required('Confirm Password is required')
    }),

    onSubmit: async (values, { resetForm, setSubmitting }) => {
      try {

        if (selectedUser) {
          // EDIT
          const payload: any = {
            full_name: values.fullName,
            email: values.email,
            mobile: values.mobile,
            user_type: values.role,
            isactive: selectedUser.isactive ?? 1
          };

          if (values.password && values.password.trim().length >= 6) {
            payload.password = values.password;
          }

          await axiosInstance.put(
            `/users/update-users/${selectedUser.user_id}`,
            payload
          );
          alert(selectedUser ? "User updated successfully" : "User added successfully");
        } else {
          // ADD
          const payload = {
            fullName: values.fullName,
            email: values.email,
            mobile: values.mobile,
            password: values.password,
            role: values.role
          };

          await axiosInstance.post('/users/adduser', payload);
          alert(selectedUser ? "User updated successfully" : "User added successfully");
        }

        refresh();
        resetForm();
        const modal = document.getElementById('add_user');
        if (modal) {
          (window as any).bootstrap.Modal.getInstance(modal)?.hide();
       }

      } catch (err: any) {
        alert(err.response?.data?.message || 'Unable to save this user.');
      }
       finally {
          setSubmitting(false);
       }
    },
  });

  useEffect(() => {
    if (selectedUser) {
      formik.setValues({
        fullName: selectedUser.full_name || '',
        email: selectedUser.email || '',
        mobile: selectedUser.mobile || '',
        role: selectedUser.user_type || '',
        password: '',
        confirmPassword: ''
      });
    } else {
      formik.resetForm();
    }
  }, [selectedUser]);

  return (
    <div id="add_user" className="modal fade">
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">

          {/* HEADER */}
          <div className="modal-header">
            <h4>{selectedUser ? 'Edit User' : 'Add New User'}</h4>
            <button
              id="closeModal"
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              title="Close"
              aria-label="Close"
            ></button>
          </div>

          <form onSubmit={formik.handleSubmit}>
            <div className="modal-body">

              {/* FULL NAME */}
              <label className="form-label">Full Name</label>
              <input
                type="text"
                name="fullName"
                className="form-control"
                placeholder="Enter full name"
                value={formik.values.fullName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
              {formik.touched.fullName && formik.errors.fullName && (
                <div className="text-danger">{formik.errors.fullName}</div>
              )}

              {/* EMAIL */}
              <label className="form-label mt-3">Email</label>
              <input
                type="email"
                name="email"
                className="form-control"
                placeholder="Enter email address"
                value={formik.values.email}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}

              />
              {formik.touched.email && formik.errors.email && (
                <div className="text-danger">{formik.errors.email}</div>
              )}

              {/* MOBILE */}
              <label className="form-label mt-3">Mobile</label>
              <input
                type="text"
                name="mobile"
                className="form-control"
                placeholder="Enter 10 digit mobile number"
                value={formik.values.mobile}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}

              />
              {formik.touched.mobile && formik.errors.mobile && (
                <div className="text-danger">{formik.errors.mobile}</div>
              )}

              {/* ROLE */}
              <label htmlFor="role" className="form-label mt-3">Role</label>
              <select
                id="role"
                name="role"
                title="Role"
                className="form-control"
                value={formik.values.role}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              >
                <option value="">Select Role</option>
                {ROLE_TYPES.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              {formik.touched.role && formik.errors.role && (
                <div className="text-danger">{formik.errors.role}</div>
              )}

              {/* PASSWORD */}
              <label className="form-label mt-3">
                Password {selectedUser && '(leave blank to keep unchanged)'}
              </label>
              <input
                type="password"
                name="password"
                className="form-control"
                placeholder="Enter password (minimum 6 characters)"
                value={formik.values.password}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
              {formik.touched.password && formik.errors.password && (
                <div className="text-danger">{formik.errors.password}</div>
              )}

              {!selectedUser && (
                <>
                  {/* CONFIRM PASSWORD */}
                  <label className="form-label mt-3">Confirm Password</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    className="form-control"
                    placeholder="Re-enter password"
                    value={formik.values.confirmPassword}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                  />
                  {formik.touched.confirmPassword && formik.errors.confirmPassword && (
                    <div className="text-danger">{formik.errors.confirmPassword}</div>
                  )}
                </>
              )}

            </div>

            {/* FOOTER */}
            <div className="modal-footer">
              <button className="btn btn-secondary" data-bs-dismiss="modal">
                Cancel
              </button>

              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={formik.isSubmitting}
              >
                {formik.isSubmitting 
                  ? (selectedUser ? "Updating..." : "Adding...") 
                  : (selectedUser ? "Update User" : "Add User")}
              </button>
            </div>

          </form>

        </div>
      </div>
    </div>
  );
};

export default AddUser;