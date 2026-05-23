const API_BASE_URL = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:5003/api';

export default API_BASE_URL;
