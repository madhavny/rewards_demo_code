

import React, { useState } from 'react';
import { X, Users, Check, AlertCircle } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { addInfluencer } from '@/store/dashboardSlice';
import { showToast } from './ShowToast';
const AddForm = ({
  isOpen,
  onClose,
  title,
  type}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const dispatch = useDispatch()
  const [formData, setFormData] = useState({
    name: '',
    mobileNo: '',
    uniqueId: '',
    district: '',
    state: ''
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Validation rules
  const validateField = (name, value) => {
    switch (name) {
      case 'name':
        if (!value.trim()) return 'Name is required';
        if (value.trim().length < 2) return 'Name must be at least 2 characters';
        return '';
      
      case 'mobileNo':
        if (!value) return 'Mobile is required';
        if (!/^\d{10}$/.test(value)) return 'Mobile must be exactly 10 digits';
        return '';
      
      case 'uniqueId':
        if (!value) return 'Code is required';
        if (value.length < 3) return 'Code must be at least 3 characters';
        return '';
      
      default:
        return '';
    }
  };

  // Validate all fields
  const validateForm = () => {
    const newErrors = {};
    Object.keys(formData).forEach(key => {
      const error = validateField(key, formData[key]);
      if (error) newErrors[key] = error;
    });
    return newErrors;
  };

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Limit mobile to 10 digits
    if (name === 'mobileNo' && value.length > 10) return;
    
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (touched[name]) {
      const error = validateField(name, value);
      setErrors(prev => ({ ...prev, [name]: error }));
    }
  };

  // Handle blur
  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    const error = validateField(name, value);
    setErrors(prev => ({ ...prev, [name]: error }));
  };

  // Handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const allTouched = Object.keys(formData).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setTouched(allTouched);

    // Validate
    const newErrors = validateForm();
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    // Submit
    setIsSubmitting(true);
    
    let data = formData
    data.type = type;
    data.influencerType = type == 1 ? "Distributor" : "Super Stockist";
    console.log(data,"this is final data")
    const result = await dispatch(addInfluencer({ data })).unwrap();
    if (result.success) {
      showToast("success", "Success", result.message);
      handleClose();
    } else {
      showToast("error", "Error", result.message);
    }
    setIsSubmitting(false);
    setShowSuccess(true);
    
    // Reset after 2 seconds
    setTimeout(() => {
      handleReset();
      setShowSuccess(false);
    }, 2000);
  };

  // Handle reset
  const handleReset = () => {
    setFormData({
      name: '',
      mobileNo: '',
      uniqueId: '',
      district: '',
      state: ''
    });
    setErrors({});
    setTouched({});
  };

  // Handle close
  const handleClose = () => {
    onClose()
  };

  if (!isOpen) return null;

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 border-b flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-600" />
              Add {title}
            </h2>
            <button
              type="button"
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-100 rounded-full"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Form Content */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6">
              {/* Success Message */}
              {showSuccess && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3 animate-fade-in">
                  <Check className="w-5 h-5 text-green-600" />
                  <span className="text-green-800 font-medium">Distributor added successfully!</span>
                </div>
              )}

              {/* Row 1: Name and Mobile */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Full Name */}
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`w-full px-4 py-3 rounded-lg border ${
                      errors.name && touched.name
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-gray-300 focus:ring-blue-500'
                    } focus:outline-none focus:ring-2 transition-all`}
                    placeholder="Enter full name"
                  />
                  {errors.name && touched.name && (
                    <div className="flex items-center gap-1 mt-1 text-red-600 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.name}</span>
                    </div>
                  )}
                </div>

                {/* Mobile Number */}
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    name="mobileNo"
                    value={formData.mobileNo}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    maxLength={10}
                    className={`w-full px-4 py-3 rounded-lg border ${
                      errors.mobileNo && touched.mobileNo
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-gray-300 focus:ring-blue-500'
                    } focus:outline-none focus:ring-2 transition-all`}
                    placeholder="Enter 10 digit mobile"
                  />
                  {errors.mobileNo && touched.mobileNo && (
                    <div className="flex items-center gap-1 mt-1 text-red-600 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.mobileNo}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Row 2: Code, Batch, State */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Distributor Code */}
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {title} Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="uniqueId"
                    value={formData.uniqueId}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`w-full px-4 py-3 rounded-lg border ${
                      errors.uniqueId && touched.uniqueId
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-gray-300 focus:ring-blue-500'
                    } focus:outline-none focus:ring-2 transition-all`}
                    placeholder="Enter code"
                  />
                  {errors.uniqueId && touched.uniqueId && (
                    <div className="flex items-center gap-1 mt-1 text-red-600 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errors.uniqueId}</span>
                    </div>
                  )}
                </div>

                {/* Batch */}
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Batch
                  </label>
                  <input
                    type="text"
                    name="district"
                    value={formData.district}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    placeholder="Enter batch"
                  />
                </div>

                {/* State */}
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State
                  </label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    placeholder="Enter state"
                  />
                </div>
              </div>
            </div>

            {/* Footer with Buttons */}
            <div className="border-t bg-gray-50 px-6 py-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-8 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Adding...
                  </span>
                ) : (
                  'Add ' +"  "+ title
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="px-8 py-3 bg-orange-500 text-white font-medium rounded-lg hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 transition-all transform hover:scale-105 active:scale-95"
              >
                Discard All
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddForm;