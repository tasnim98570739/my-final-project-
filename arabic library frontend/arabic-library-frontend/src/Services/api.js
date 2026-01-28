import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('authChange'));
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  verify: (token) => api.post('/auth/verify', {}, {
    headers: { Authorization: `Bearer ${token}` }
  }),
};

// Book APIs
export const bookAPI = {
  // Get books with filters
  getBooks: (page = 1, limit = 12, filters = {}) => {
    const params = {
      page,
      limit,
      ...filters,
    };
    return api.get('/books', { params });
  },

  // Get single book
  getBook: (id) => api.get(`/books/${id}`),

  // Create book
  createBook: (bookData) => {
    const formData = new FormData();
    
    // Append book data
    Object.keys(bookData).forEach(key => {
      if (bookData[key] !== null && bookData[key] !== undefined) {
        if (key === 'cover_image' || key === 'pdf_file' || key === 'epub_file') {
          if (bookData[key] instanceof File) {
            formData.append(key, bookData[key]);
          }
        } else {
          formData.append(key, bookData[key]);
        }
      }
    });
    
    return api.post('/books', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Update book
  updateBook: (id, bookData) => {
    const formData = new FormData();
    
    Object.keys(bookData).forEach(key => {
      if (bookData[key] !== null && bookData[key] !== undefined) {
        if (key === 'cover_image' && bookData[key] instanceof File) {
          formData.append(key, bookData[key]);
        } else {
          formData.append(key, bookData[key]);
        }
      }
    });
    
    return api.put(`/books/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Delete book
  deleteBook: (id) => api.delete(`/books/${id}`),

  // Favorite actions
  addFavorite: (bookId) => api.post(`/books/${bookId}/favorite`),
  removeFavorite: (bookId) => api.delete(`/books/${bookId}/favorite`),
  checkFavorite: (bookId) => api.get(`/books/${bookId}/favorite-status`),

  // Review actions
  addReview: (bookId, review) => api.post(`/books/${bookId}/review`, review),
  updateReview: (bookId, review) => api.put(`/books/${bookId}/review`, review),
  deleteReview: (bookId) => api.delete(`/books/${bookId}/review`),

  // Download book
  downloadBook: (bookId, format = 'pdf') => 
    api.get(`/books/${bookId}/download/${format}`, { responseType: 'blob' }),
};

// Category APIs
export const categoryAPI = {
  getAll: () => api.get('/categories'),
  getOne: (slug) => api.get(`/categories/${slug}`),
  create: (categoryData) => api.post('/categories', categoryData),
  update: (id, categoryData) => api.put(`/categories/${id}`, categoryData),
  delete: (id) => api.delete(`/categories/${id}`),
};

// User APIs
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (userData) => api.put('/users/profile', userData),
  changePassword: (passwords) => api.put('/users/password', passwords),
  getFavorites: () => api.get('/users/favorites'),
  getReadingHistory: () => api.get('/users/history'),
  uploadAvatar: (formData) => api.post('/users/avatar', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
};

// Admin APIs
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (page = 1, limit = 20) => 
    api.get('/admin/users', { params: { page, limit } }),
  updateUser: (id, userData) => api.put(`/admin/users/${id}`, userData),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getReports: () => api.get('/admin/reports'),
};

export default api;